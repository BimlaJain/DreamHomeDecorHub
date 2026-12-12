
import "server-only";

import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";

import { Resend } from "resend";
import { razorpay } from "@/lib/razorpay";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// Escape product title before inserting it into HTML
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[char]);
}

export async function POST(request) {
    try {
        // 1. Receive Razorpay payment details
        let body;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: "Invalid request body." },
                { status: 400 }
            );
        }

        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        } = body;

        if (
            typeof razorpay_order_id !== "string" ||
            typeof razorpay_payment_id !== "string" ||
            typeof razorpay_signature !== "string" ||
            !/^[a-f0-9]{64}$/i.test(razorpay_signature)
        ) {
            return NextResponse.json(
                { error: "Invalid payment details." },
                { status: 400 }
            );
        }

        // 2. Verify Razorpay payment signature
        const expectedSignature = createHmac(
            "sha256",
            process.env.RAZORPAY_KEY_SECRET
        )
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        const expectedBuffer = Buffer.from(expectedSignature, "hex");
        const receivedBuffer = Buffer.from(razorpay_signature, "hex");

        if (
            expectedBuffer.length !== receivedBuffer.length ||
            !timingSafeEqual(expectedBuffer, receivedBuffer)
        ) {
            return NextResponse.json(
                { error: "Payment signature verification failed." },
                { status: 400 }
            );
        }

        // 3. Fetch actual order and payment from Razorpay
        const [order, payment] = await Promise.all([
            razorpay.orders.fetch(razorpay_order_id),
            razorpay.payments.fetch(razorpay_payment_id),
        ]);

        if (
            payment.order_id !== order.id ||
            payment.order_id !== razorpay_order_id
        ) {
            return NextResponse.json(
                { error: "Payment does not belong to this order." },
                { status: 400 }
            );
        }

        // 4. Verify captured payment
        if (
            payment.status !== "captured" ||
            payment.captured !== true ||
            order.status !== "paid"
        ) {
            return NextResponse.json(
                { error: "Payment has not been captured yet." },
                { status: 400 }
            );
        }

        // 5. Get trusted product and customer details
        const productId = order.notes?.product_id;
        const customerEmail = order.notes?.customer_email;

        if (
            !productId ||
            typeof customerEmail !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
        ) {
            return NextResponse.json(
                { error: "Invalid order information." },
                { status: 400 }
            );
        }

        const normalizedEmail = customerEmail.trim().toLowerCase();

        // 6. Fetch product from Supabase
        const { data: product, error: productError } =
            await supabaseAdmin
                .from("products")
                .select("id, title, price, currency, status, storage_path")
                .eq("id", productId)
                .eq("status", "published")
                .single();

        if (productError || !product || !product.storage_path) {
            return NextResponse.json(
                { error: "Product or download file not found." },
                { status: 404 }
            );
        }

        // 7. Verify amount and currency
        const expectedAmount = Math.round(Number(product.price) * 100);

        const expectedCurrency = String(
            product.currency
        ).toUpperCase();

        if (
            !Number.isSafeInteger(expectedAmount) ||
            expectedAmount <= 0 ||
            order.amount !== expectedAmount ||
            payment.amount !== expectedAmount ||
            order.currency !== expectedCurrency ||
            payment.currency !== expectedCurrency ||
            expectedCurrency !== "USD"
        ) {
            return NextResponse.json(
                { error: "Payment amount or currency mismatch." },
                { status: 400 }
            );
        }

        // 8. Save verified purchase in Supabase
        const { error: insertError } = await supabaseAdmin
            .from("purchases")
            .insert({
                product_id: product.id,
                razorpay_order_id: order.id,
                razorpay_payment_id: payment.id,
                amount: payment.amount,
                currency: payment.currency,
                customer_email: normalizedEmail,
                status: "paid",
            });

        if (insertError) {
            // Allow safe retries for an already recorded payment
            if (insertError.code !== "23505") {
                console.error("Purchase save error:", insertError);

                return NextResponse.json(
                    { error: "Unable to save purchase." },
                    { status: 500 }
                );
            }

            const { data: existingPurchase, error: existingError } =
                await supabaseAdmin
                    .from("purchases")
                    .select("id, product_id, razorpay_payment_id, status")
                    .eq("razorpay_order_id", order.id)
                    .maybeSingle();

            if (
                existingError ||
                !existingPurchase ||
                existingPurchase.product_id !== product.id ||
                existingPurchase.razorpay_payment_id !== payment.id ||
                existingPurchase.status !== "paid"
            ) {
                return NextResponse.json(
                    { error: "Purchase record verification failed." },
                    { status: 409 }
                );
            }
        }

        // 9. Generate temporary private download URL (24 hours)
        const { data: signedFile, error: storageError } =
            await supabaseAdmin.storage
                .from("product-files")
                .createSignedUrl(
                    product.storage_path,
                    60 * 60 * 24
                );

        if (storageError || !signedFile?.signedUrl) {
            console.error("PDF signed URL error:", storageError);

            return NextResponse.json(
                {
                    error: "Payment verified, but download link generation failed. Please contact support."
                },
                { status: 500 }
            );
        }

        // 10. Send purchase confirmation email using Resend
        let emailSent = false;

        try {
            if (!process.env.RESEND_API_KEY) {
                throw new Error("Resend API key is missing.");
            }

            const resend = new Resend(
                process.env.RESEND_API_KEY
            );

            const downloadUrl = signedFile.signedUrl;
            const safeProductTitle = escapeHtml(product.title);

            const { data, error } = await resend.emails.send({
                from:
                    process.env.RESEND_FROM_EMAIL ||
                    "onboarding@resend.dev",

                to: [normalizedEmail],

                subject: `Your purchase is ready - ${product.title}`,

                html: `
                    <!DOCTYPE html>
                    <html>
                    <body style="
                        margin: 0;
                        padding: 30px 15px;
                        background: #f7f7f7;
                        font-family: Arial, sans-serif;
                        color: #222;
                    ">
                        <div style="
                            max-width: 560px;
                            margin: auto;
                            padding: 35px;
                            background: #ffffff;
                            border-radius: 12px;
                        ">
                            <h1 style="color: #111;">
                                Thank you for your purchase!
                            </h1>

                            <p>
                                Your payment was successful.
                            </p>

                            <p>
                                You purchased:
                                <strong>${safeProductTitle}</strong>
                            </p>

                            <p>
                                Your digital product is ready.
                                Click below to download it.
                            </p>

                            <div style="margin: 30px 0;">
                                <a
                                    href="${downloadUrl}"
                                    style="
                                        display: inline-block;
                                        background: #111111;
                                        color: #ffffff;
                                        padding: 15px 28px;
                                        text-decoration: none;
                                        border-radius: 6px;
                                        font-weight: bold;
                                    "
                                >
                                    Download Your Product
                                </a>
                            </div>

                            <p style="
                                color: #777;
                                font-size: 13px;
                            ">
                                This download link expires in 24 hours.
                            </p>

                            <hr style="
                                border: none;
                                border-top: 1px solid #eeeeee;
                                margin: 30px 0;
                            ">

                            <p>
                                Thank you for shopping with
                                <strong>Styled by Vimal</strong>.
                            </p>

                            <p style="
                                color: #999;
                                font-size: 12px;
                            ">
                                This is an automated purchase confirmation email.
                            </p>
                        </div>
                    </body>
                    </html>
                `,
            });

            if (error) {
                throw new Error(error.message);
            }

            emailSent = true;

            console.log("Purchase email sent:", data?.id);

        } catch (emailError) {
            console.error(
                "Purchase email error:",
                emailError
            );
        }

        // 11. Return verified purchase details
        return NextResponse.json({
            success: true,
            message: "Payment verified successfully.",
            productName: product.title,
            downloadUrl: signedFile.signedUrl,
            emailSent,
        });

    } catch (error) {
        console.error("Payment Verification Error:", error);

        return NextResponse.json(
            { error: "Unable to verify payment." },
            { status: 500 }
        );
    }
}
