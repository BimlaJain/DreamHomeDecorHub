
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function archiveProduct(formData) {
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
    if (
        !process.env.ADMIN_EMAIL ||
        user.email !== process.env.ADMIN_EMAIL
    ) {
        redirect("/");
    }

    const id = formData.get("id")?.toString();

    if (!id) {
        throw new Error("Product ID is required.");
    }

    // Soft delete: archive product
    const { data, error } = await supabase
        .from("products")
        .update({ status: "archived" })
        .eq("id", id)
        .select("id");

    if (error) {
        throw new Error(error.message);
    }

    if (!data || data.length === 0) {
        throw new Error("Product not found or update not permitted.");
    }

    revalidatePath("/admin");
    revalidatePath("/");

    redirect("/admin");
}

export async function changeProductStatus(formData) {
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
    if (
        !process.env.ADMIN_EMAIL ||
        user.email !== process.env.ADMIN_EMAIL
    ) {
        redirect("/");
    }

    const id = formData.get("id")?.toString();
    const status = formData.get("status")?.toString();

    if (!id || !["draft", "published"].includes(status)) {
        throw new Error("Invalid product status.");
    }

    const { data, error } = await supabase
        .from("products")
        .update({ status })
        .eq("id", id)
        .select("id");

    if (error) {
        throw new Error(error.message);
    }

    if (!data || data.length === 0) {
        throw new Error("Product not found or update not permitted.");
    }

    revalidatePath("/admin");
    revalidatePath("/");

    redirect("/admin");
}

export async function restoreProduct(formData) {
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
    if (
        !process.env.ADMIN_EMAIL ||
        user.email !== process.env.ADMIN_EMAIL
    ) {
        redirect("/");
    }

    const id = formData.get("id")?.toString();

    if (!id) {
        throw new Error("Product ID is required.");
    }

    // Restore archived product as draft
    const { data, error } = await supabase
        .from("products")
        .update({ status: "draft" })
        .eq("id", id)
        .eq("status", "archived")
        .select("id");

    if (error) {
        throw new Error(error.message);
    }

    if (!data || data.length === 0) {
        throw new Error("Archived product not found or update not permitted.");
    }

    revalidatePath("/admin");
    revalidatePath("/");

    redirect("/admin");
}


