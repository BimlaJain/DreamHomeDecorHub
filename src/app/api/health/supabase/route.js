
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(request) {
    const token = process.env.HEALTH_CHECK_TOKEN;

    if (
        !token ||
        request.headers.get("authorization") !== `Bearer ${token}`
    ) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const { error } = await supabaseAdmin
            .from("products")
            .select("id", { head: true })
            .limit(1);

        if (error) {
            console.error("Supabase health check failed:", error);

            return NextResponse.json(
                { success: false, message: "Database unavailable" },
                { status: 503 }
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Health check error:", error);

        return NextResponse.json(
            { success: false, message: "Health check failed" },
            { status: 503 }
        );
    }
}
