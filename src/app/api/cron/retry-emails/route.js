
import "server-only";

import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendPurchaseEmail } from "@/lib/email/purchase-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
        console.error("CRON_SECRET is not configured");

        return NextResponse.json(
            { error: "Cron secret is not configured" },
            { status: 500 }
        );
    }

    const authorization = request.headers.get("authorization");
    console.log("Cron auth diagnostic:", {
        secretExists: Boolean(cronSecret),
        headerExists: Boolean(authorization),
        bearerPrefix: authorization?.startsWith("Bearer "),
        headerLength: authorization?.length,
        expectedLength: `Bearer ${cronSecret}`.length,
    });

    if (authorization !== `Bearer ${cronSecret}`) {
        return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const now = new Date().toISOString();

        // Fetch pending paid purchases.
        const { data: pending, error: pendingError } =
            await supabaseAdmin
                .from("purchases")
                .select("id")
                .eq("status", "paid")
                .eq("email_status", "pending")
                .not("customer_email", "is", null)
                .limit(20);

        if (pendingError) {
            throw pendingError;
        }

        // Fetch failed emails whose retry time has arrived.
        const { data: failed, error: failedError } =
            await supabaseAdmin
                .from("purchases")
                .select("id")
                .eq("status", "paid")
                .eq("email_status", "failed")
                .not("customer_email", "is", null)
                .lt("email_retry_count", 3)
                .or(
                    `email_next_retry_at.is.null,email_next_retry_at.lte.${now}`
                )
                .limit(20);

        if (failedError) {
            throw failedError;
        }

        // Remove duplicate purchase IDs.
        const purchaseIds = [
            ...new Set([
                ...(pending || []).map((item) => item.id),
                ...(failed || []).map((item) => item.id),
            ]),
        ];

        const results = [];

        // Process sequentially.
        for (const purchaseId of purchaseIds) {
            try {
                const result = await sendPurchaseEmail(purchaseId);

                results.push({
                    purchaseId,
                    ...result,
                });
            } catch (error) {
                console.error(
                    `Purchase email error (${purchaseId}):`,
                    error
                );

                results.push({
                    purchaseId,
                    sent: false,
                    error: "Email processing failed",
                });
            }
        }

        const sent = results.filter(
            (item) => item.sent
        ).length;

        const skipped = results.filter(
            (item) => item.skipped
        ).length;

        const failedCount = results.filter(
            (item) => !item.sent && !item.skipped
        ).length;

        return NextResponse.json({
            success: true,
            checked: purchaseIds.length,
            sent,
            skipped,
            failed: failedCount,
            results,
        });

    } catch (error) {
        console.error("Email retry cron failed:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Email retry process failed",
            },
            { status: 500 }
        );
    }
}
