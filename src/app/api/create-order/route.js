
import { NextResponse } from "next/server";

import { razorpay } from "@/lib/razorpay";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request) {
    try {
        let body;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: "Invalid request body." },
                { status: 400 }
            );
        }

        const { productId, email } = body;

        if (!productId || typeof productId !== "string") {
            return NextResponse.json(
                { error: "Product ID is required." },
                { status: 400 }
            );
        }

        if (
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return NextResponse.json(
                { error: "A valid email address is required." },
                { status: 400 }
            );
        }

        const { data: product, error } = await supabaseAdmin
            .from("products")
            .select("id, title, slug, price, currency, status")
            .eq("id", productId)
            .eq("status", "published")
            .single();

        if (error || !product) {
            return NextResponse.json(
                { error: "Product not found." },
                { status: 404 }
            );
        }

        const price = Number(product.price);
        const currency = String(product.currency).toUpperCase();

        if (
            !Number.isFinite(price) ||
            price <= 0 ||
            currency !== "USD"
        ) {
            return NextResponse.json(
                { error: "Invalid product price or currency." },
                { status: 400 }
            );
        }

        const amount = Math.round(price * 100);

        if (Math.abs(price * 100 - amount) > 0.000001) {
            return NextResponse.json(
                { error: "Invalid price precision." },
                { status: 400 }
            );
        }

        const order = await razorpay.orders.create({
            amount,
            currency,
            receipt: `prd_${product.id.slice(0, 8)}_${Date.now()}`,
            notes: {
                product_id: product.id,
                product_slug: product.slug,
                customer_email: email.trim().toLowerCase(),
            },
        });

        return NextResponse.json({
            success: true,
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
            productName: product.title,
        });

    } catch (error) {
        console.error("Create Order Error:", error);

        return NextResponse.json(
            { error: "Unable to create payment order." },
            { status: 500 }
        );
    }
}
