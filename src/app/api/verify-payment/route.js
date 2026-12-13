
import "server-only";

import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";

import { razorpay } from "@/lib/razorpay";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendPurchaseEmail } from "@/lib/email/purchase-email";

export const runtime = "nodejs";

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
        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        if (!keySecret) {
            console.error("RAZORPAY_KEY_SECRET is missing.");

            return NextResponse.json(
                { error: "Payment verification is not configured." },
                { status: 500 }
            );
        }

        const expectedSignature = createHmac(
            "sha256",
            keySecret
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
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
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
        let purchase;

        const { data: insertedPurchase, error: insertError } =
            await supabaseAdmin
                .from("purchases")
                .insert({
                    product_id: product.id,
                    razorpay_order_id: order.id,
                    razorpay_payment_id: payment.id,
                    amount: payment.amount,
                    currency: payment.currency,
                    customer_email: normalizedEmail,
                    status: "paid",
                })
                .select("id, email_status")
                .single();

        if (!insertError) {
            purchase = insertedPurchase;

        } else if (insertError.code === "23505") {

            // Check existing purchase to prevent duplicate records.
            const { data: existingPurchase, error: existingError } =
                await supabaseAdmin
                    .from("purchases")
                    .select(
                        "id, product_id, razorpay_order_id, razorpay_payment_id, status, email_status"
                    )
                    .eq("razorpay_order_id", order.id)
                    .maybeSingle();

            if (
                existingError ||
                !existingPurchase ||
                existingPurchase.product_id !== product.id ||
                existingPurchase.razorpay_order_id !== order.id ||
                existingPurchase.razorpay_payment_id !== payment.id ||
                existingPurchase.status !== "paid"
            ) {
                return NextResponse.json(
                    { error: "Purchase record verification failed." },
                    { status: 409 }
                );
            }

            purchase = existingPurchase;

        } else {
            console.error("Purchase save error:", insertError);

            return NextResponse.json(
                { error: "Unable to save purchase." },
                { status: 500 }
            );
        }

        // 9. Generate a temporary download URL for the frontend.
        // Email service independently generates its own fresh signed URL.
        let downloadUrl = null;

        const { data: signedFile, error: storageError } =
            await supabaseAdmin.storage
                .from("product-files")
                .createSignedUrl(
                    product.storage_path,
                    60 * 60 * 24
                );

        if (storageError || !signedFile?.signedUrl) {
            console.error("PDF signed URL error:", storageError);
        } else {
            downloadUrl = signedFile.signedUrl;
        }

        // 10. Send purchase email through centralized email service.
        // Atomic claiming and retry handling are managed by this service.
        let emailSent = false;
        let emailSkipped = false;
        let emailError = null;

        try {
            const emailResult = await sendPurchaseEmail(purchase.id);

            emailSent = emailResult.sent || false;
            emailSkipped = emailResult.skipped || false;
            emailError = emailResult.error || null;

            console.log("Purchase email result:", emailResult);

        } catch (error) {
            // Payment is already verified and saved.
            // Do not mark the purchase as failed because email failed.
            emailError = error.message || "Email processing failed";

            console.error(
                "Purchase email processing error:",
                error
            );
        }

        // 11. Return verified purchase details
        return NextResponse.json({
            success: true,
            message: "Payment verified successfully.",
            productName: product.title,
            downloadUrl,
            emailSent,
            emailSkipped,
            emailError,
        });

    } catch (error) {
        console.error("Payment Verification Error:", error);

        return NextResponse.json(
            { error: "Unable to verify payment." },
            { status: 500 }
        );
    }
}
