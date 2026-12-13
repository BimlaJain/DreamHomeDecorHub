
import "server-only";

import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase/admin";

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[char]);
}

const RETRY_DELAYS = [1, 5, 15];

async function markEmailFailed(
    purchaseId,
    retryCount,
    errorMessage
) {
    const nextRetryAt =
        retryCount < 3
            ? new Date(
                Date.now() +
                RETRY_DELAYS[retryCount] * 60 * 1000
            ).toISOString()
            : null;

    const { error } = await supabaseAdmin
        .from("purchases")
        .update({
            email_status: "failed",
            email_error: String(errorMessage).slice(0, 1000),
            email_next_retry_at: nextRetryAt,
        })
        .eq("id", purchaseId)
        .eq("email_status", "sending");

    if (error) {
        console.error(
            "Could not mark email as failed:",
            error
        );
    }
}

export async function sendPurchaseEmail(purchaseId) {
    // Atomically claim purchase email.
    const { data: claimed, error: claimError } =
        await supabaseAdmin.rpc("claim_purchase_email", {
            p_purchase_id: purchaseId,
        });

    if (claimError) {
        throw new Error("Could not claim purchase email");
    }

    const purchase = claimed?.[0];

    if (!purchase) {
        return {
            sent: false,
            skipped: true,
            reason: "Email already claimed, sent, or not eligible",
        };
    }

    const retryCount = purchase.email_retry_count;

    try {
        if (!process.env.RESEND_API_KEY) {
            throw new Error("Resend API key is missing");
        }

        if (!purchase.customer_email) {
            throw new Error("Customer email is missing");
        }

        // Fetch trusted product information.
        const { data: product, error: productError } =
            await supabaseAdmin
                .from("products")
                .select("id,title,storage_path")
                .eq("id", purchase.product_id)
                .maybeSingle();

        if (productError || !product?.storage_path) {
            throw new Error(
                "Product or PDF file could not be found"
            );
        }

        if (!product.title) {
            throw new Error("Product title is missing");
        }

        // Generate private PDF URL.
        const { data: signedFile, error: signedUrlError } =
            await supabaseAdmin.storage
                .from("product-files")
                .createSignedUrl(
                    product.storage_path,
                    60 * 60 * 24
                );

        if (signedUrlError || !signedFile?.signedUrl) {
            throw new Error(
                "Could not generate PDF download link"
            );
        }

        const safeTitle = escapeHtml(product.title);
        const safeUrl = escapeHtml(signedFile.signedUrl);

        const resend = new Resend(
            process.env.RESEND_API_KEY
        );

        // Different key for each intentional attempt.
        const idempotencyKey =
            `purchase-email-${purchase.id}-attempt-${retryCount}`;

        const { data, error } = await resend.emails.send(
            {
                from:
                    process.env.RESEND_FROM_EMAIL ||
                    "onboarding@resend.dev",

                to: [purchase.customer_email],

                subject: `Your download is ready: ${product.title}`,

                html: `
                    <!DOCTYPE html>
                    <html>
                    <body style="
                        font-family: Arial, sans-serif;
                        max-width: 600px;
                        margin: auto;
                        padding: 25px;
                        color: #222;
                    ">
                        <h2>Thank you for your purchase!</h2>

                        <p>
                            Your digital product
                            <strong>${safeTitle}</strong>
                            is ready.
                        </p>

                        <p>
                            <a
                                href="${safeUrl}"
                                style="
                                    display: inline-block;
                                    padding: 12px 22px;
                                    background: #111;
                                    color: #fff;
                                    text-decoration: none;
                                    border-radius: 6px;
                                "
                            >
                                Download your PDF
                            </a>
                        </p>

                        <p>
                            This download link expires in 24 hours.
                        </p>

                        <p>— Styled by Vimal</p>
                    </body>
                    </html>
                `,
            },
            {
                headers: {
                    "Idempotency-Key": idempotencyKey,
                },
            }
        );

        if (error) {
            throw new Error(
                error.message || "Email sending failed"
            );
        }

        // Mark email as sent.
        const { error: sentUpdateError } =
            await supabaseAdmin
                .from("purchases")
                .update({
                    email_status: "sent",
                    email_sent_at: new Date().toISOString(),
                    email_error: null,
                    email_next_retry_at: null,
                })
                .eq("id", purchaseId)
                .eq("email_status", "sending");

        if (sentUpdateError) {
            console.error(
                "Email accepted but database update failed:",
                sentUpdateError
            );

            return {
                sent: true,
                statusUpdateFailed: true,
                resendId: data?.id || null,
            };
        }

        return {
            sent: true,
            resendId: data?.id || null,
        };

    } catch (error) {
        await markEmailFailed(
            purchaseId,
            retryCount,
            error.message || error
        );

        console.error(
            "Purchase email failed:",
            error
        );

        return {
            sent: false,
            error: error.message || "Email sending failed",
        };
    }
}
