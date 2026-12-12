
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function createProduct(formData) {
    const supabase = await createClient();

    // Verify logged-in user
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        redirect("/admin/login");
    }

    // Verify admin email
    if (user.email !== process.env.ADMIN_EMAIL) {
        redirect("/");
    }

    const product = {
        title: formData.get("title")?.toString().trim(),
        slug: formData.get("slug")?.toString().trim(),
        subtitle: formData.get("subtitle")?.toString().trim(),
        description: formData.get("description")?.toString().trim(),
        category: formData.get("category")?.toString().trim(),
        price: Number(formData.get("price")),
        old_price: Number(formData.get("old_price")),
        currency: formData.get("currency")?.toString() || "USD",
        format: formData.get("format")?.toString() || "PDF",
        delivery: "Instant digital download",
        status: "draft",
    };

    if (
        !product.title ||
        !product.slug ||
        !product.description ||
        !product.category ||
        !Number.isFinite(product.price) ||
        product.price < 0 ||
        !Number.isFinite(product.old_price) ||
        product.old_price < 0
    ) {
        throw new Error("Please enter valid product details.");
    }

    const { error } = await supabase
        .from("products")
        .insert(product);

    if (error) {
        throw new Error(error.message);
    }

    redirect("/admin");
}
