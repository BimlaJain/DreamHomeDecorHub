
import "server-only";

import { NextResponse } from "next/server";
import crypto from "crypto";
import { Resend } from "resend";
import { razorpay } from "@/lib/razorpay";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const resend = new Resend(process.env.RESEND_API_KEY);

function verifyWebhookSignature(rawBody, signature, secret) {
    if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) {
        return false;
    }

    const expected = crypto
        .createHmac("sha256", secret)
        .update(rawBody)
        .digest();

    const received = Buffer.from(signature, "hex");

    return (
        received.length === expected.length &&
        crypto.timingSafeEqual(received, expected)
    );
}

async function sendPurchaseEmail({ email, title, downloadUrl }) {
    const result = await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev",
        to: email,
        subject: `Your download is ready: ${title}`,
        html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Thank you for your purchase!</h2>
        <p>Your digital product <strong>${title}</strong> is ready.</p>
        <p>
          <a href="${downloadUrl}"
             style="display:inline-block;padding:12px 22px;background:#111;color:#fff;text-decoration:none;border-radius:6px">
            Download your PDF
          </a>
        </p>
        <p>This download link expires in 24 hours. If it expires, please contact us.</p>
        <p>— Styled by Vimal</p>
      </div>
    `,
    });

    if (result.error) {
        throw new Error(result.error.message || "Email delivery failed");
    }
}

async function fulfillCapturedPayment(paymentEntity) {
    const paymentId = paymentEntity?.id;
    const orderId = paymentEntity?.order_id;

    if (!paymentId || !orderId) {
        throw new Error("Payment or order ID missing from captured event");
    }

    // Fetch trusted payment and order details directly from Razorpay.
    const [payment, order] = await Promise.all([
        razorpay.payments.fetch(paymentId),
        razorpay.orders.fetch(orderId),
    ]);

    if (payment.status !== "captured" || !payment.captured) {
        throw new Error("Payment is not captured");
    }

    if (order.status !== "paid") {
        throw new Error("Razorpay order is not paid");
    }

    if (
        payment.order_id !== order.id ||
        payment.amount !== order.amount ||
        payment.currency !== order.currency
    ) {
        throw new Error("Payment and order details do not match");
    }

    const productId = order.notes?.product_id;
    const customerEmail = (
        order.notes?.customer_email ||
        payment.email ||
        ""
    ).trim().toLowerCase();

    if (!productId || !customerEmail) {
        throw new Error("Product ID or customer email missing from order");
    }

    // Do not compare against today's product price or published status.
    // The customer paid the amount recorded on this Razorpay order.
    const { data: product, error: productError } = await supabaseAdmin
        .from("products")
        .select("id,title,slug,storage_path")
        .eq("id", productId)
        .maybeSingle();

    if (productError || !product?.storage_path) {
        throw new Error("Product or its PDF file could not be found");
    }

    // Insert purchase. Unique order/payment constraints protect against
    // the same payment being fulfilled more than once.
    let purchase;
    let isNewPurchase = false;

    const { data: insertedPurchase, error: insertError } =
        await supabaseAdmin
            .from("purchases")
            .insert({
                product_id: product.id,
                razorpay_order_id: order.id,
                razorpay_payment_id: payment.id,
                amount: payment.amount,
                currency: payment.currency,
                customer_email: customerEmail,
                status: "paid",
            })
            .select("id,email_status")
            .single();

    if (!insertError) {
        purchase = insertedPurchase;
        isNewPurchase = true;
    } else if (insertError.code === "23505") {
        const { data: existingPurchase, error: existingError } =
            await supabaseAdmin
                .from("purchases")
                .select(
                    "id,product_id,razorpay_order_id,razorpay_payment_id,status,email_status"
                )
                .eq("razorpay_order_id", order.id)
                .maybeSingle();

        if (existingError || !existingPurchase) {
            throw new Error("Could not verify the existing purchase");
        }

        if (
            existingPurchase.product_id !== product.id ||
            existingPurchase.razorpay_payment_id !== payment.id ||
            existingPurchase.status !== "paid"
        ) {
            throw new Error("Existing purchase does not match this payment");
        }

        purchase = existingPurchase;
    } else {
        throw new Error(insertError.message || "Could not save purchase");
    }

    // Claim the email send. Only one request can change pending/failed
    // to sending, preventing repeated webhook deliveries from emailing again.
    const { data: emailClaim, error: claimError } = await supabaseAdmin
        .from("purchases")
        .update({
            email_status: "sending",
            email_error: null,
        })
        .eq("id", purchase.id)
        .in("email_status", ["pending", "failed"])
        .select("id")
        .maybeSingle();

    if (claimError) {
        throw new Error("Could not claim purchase email delivery");
    }

    if (!emailClaim) {
        return {
            purchaseCreated: isNewPurchase,
            emailSent: false,
            emailSkipped: true,
        };
    }

    try {
        const { data: signedFile, error: signedUrlError } =
            await supabaseAdmin.storage
                .from("product-files")
                .createSignedUrl(product.storage_path, 60 * 60 * 24);

        if (signedUrlError || !signedFile?.signedUrl) {
            throw new Error("Could not create the PDF download link");
        }

        await sendPurchaseEmail({
            email: customerEmail,
            title: product.title,
            downloadUrl: signedFile.signedUrl,
        });

        const { error: sentUpdateError } = await supabaseAdmin
            .from("purchases")
            .update({
                email_status: "sent",
                email_sent_at: new Date().toISOString(),
                email_error: null,
            })
            .eq("id", purchase.id);

        if (sentUpdateError) {
            // The email may already have gone out. Do not send it again blindly.
            console.error("Could not mark purchase email as sent:", sentUpdateError);
        }

        return {
            purchaseCreated: isNewPurchase,
            emailSent: true,
        };
    } catch (emailError) {
        await supabaseAdmin
            .from("purchases")
            .update({
                email_status: "failed",
                email_error: String(emailError.message || emailError).slice(0, 1000),
            })
            .eq("id", purchase.id);

        // Purchase remains paid. Email can be retried separately.
        console.error("Purchase email failed:", emailError);

        return {
            purchaseCreated: isNewPurchase,
            emailSent: false,
        };
    }
}

export async function GET() {
    return NextResponse.json({
        success: true,
        message: "Styled by Vimal Razorpay webhook is active",
    });
}


export async function POST(request) {
    try {
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

        if (!webhookSecret) {
            console.error("RAZORPAY_WEBHOOK_SECRET is not configured");
            return NextResponse.json(
                { error: "Webhook is not configured" },
                { status: 500 }
            );
        }

        // Read raw text first. Never parse JSON before signature verification.
        const rawBody = await request.text();
        const signature = request.headers.get("x-razorpay-signature");

        if (!verifyWebhookSignature(rawBody, signature, webhookSecret)) {
            return NextResponse.json(
                { error: "Invalid webhook signature" },
                { status: 400 }
            );
        }

        let event;

        try {
            event = JSON.parse(rawBody);
        } catch {
            return NextResponse.json(
                { error: "Invalid JSON payload" },
                { status: 400 }
            );
        }

        const eventId = request.headers.get("x-razorpay-event-id");
        const eventType = event?.event;

        if (!eventId || !eventType) {
            return NextResponse.json(
                { error: "Missing event ID or event type" },
                { status: 400 }
            );
        }

        const paymentEntity =
            event?.payload?.payment?.entity || null;

        const orderId = paymentEntity?.order_id || null;
        const paymentId = paymentEntity?.id || null;

        // Persist the verified event before processing it.

        // Persist the verified event and atomically claim processing.
        // A newly inserted event is immediately owned by this request.
        const { error: eventInsertError } = await supabaseAdmin
            .from("razorpay_webhook_events")
            .insert({
                event_id: eventId,
                event_type: eventType,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                status: "processing",
                payload: event,
            });

        if (eventInsertError?.code === "23505") {
            // This event was already received. Check its current status.
            const { data: existingEvent, error: existingEventError } =
                await supabaseAdmin
                    .from("razorpay_webhook_events")
                    .select("status")
                    .eq("event_id", eventId)
                    .maybeSingle();

            if (existingEventError || !existingEvent) {
                return NextResponse.json(
                    { error: "Could not check duplicate event" },
                    { status: 503 }
                );
            }

            if (existingEvent.status === "processed") {
                return NextResponse.json({
                    received: true,
                    duplicate: true,
                });
            }

            // Only one retry can atomically claim a failed or
            // previously received event.
            const { data: retryClaim, error: retryClaimError } =
                await supabaseAdmin
                    .from("razorpay_webhook_events")
                    .update({
                        status: "processing",
                        error_message: null,
                    })
                    .eq("event_id", eventId)
                    .in("status", ["failed", "received"])
                    .select("event_id")
                    .maybeSingle();

            if (retryClaimError) {
                console.error("Webhook retry claim failed:", retryClaimError);

                return NextResponse.json(
                    { error: "Could not claim webhook retry" },
                    { status: 503 }
                );
            }

            if (!retryClaim) {
                // Another request is processing it, or its status changed.
                // Ask Razorpay to retry rather than processing concurrently.
                return NextResponse.json(
                    { error: "Webhook event is already being processed" },
                    { status: 503 }
                );
            }
        } else if (eventInsertError) {
            console.error("Webhook event insert failed:", eventInsertError);

            return NextResponse.json(
                { error: "Could not save webhook event" },
                { status: 503 }
            );
        }

        try {
            if (eventType === "payment.captured") {
                if (!paymentEntity) {
                    throw new Error("Captured payment payload is missing");
                }

                await fulfillCapturedPayment(paymentEntity);
            } else if (eventType === "payment.failed") {
                // Record the event only. A failed attempt must not mark an order paid
                // or overwrite an already-paid purchase.
            } else {
                // Ignore event types not subscribed to for this integration.
            }

            const { error: processedError } = await supabaseAdmin
                .from("razorpay_webhook_events")
                .update({
                    status: "processed",
                    processed_at: new Date().toISOString(),
                    error_message: null,
                })
                .eq("event_id", eventId);

            if (processedError) {
                throw new Error("Could not mark webhook event as processed");
            }

            return NextResponse.json({ received: true });
        } catch (processingError) {
            console.error("Razorpay webhook processing failed:", processingError);

            await supabaseAdmin
                .from("razorpay_webhook_events")
                .update({
                    status: "failed",
                    error_message: String(
                        processingError.message || processingError
                    ).slice(0, 1000),
                })
                .eq("event_id", eventId);

            // Non-2xx asks Razorpay to retry delivery.
            return NextResponse.json(
                { error: "Webhook processing failed" },
                { status: 503 }
            );
        }
    } catch (error) {
        console.error("Razorpay webhook error:", error);

        return NextResponse.json(
            { error: "Webhook handler failed" },
            { status: 500 }
        );
    }
}
