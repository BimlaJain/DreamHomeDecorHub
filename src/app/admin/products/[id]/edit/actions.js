
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

const BUCKET = "product-images";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
};

// Upload image to Supabase Storage
async function uploadImage(supabase, file, folder) {
    if (!file || file.size === 0) {
        return null;
    }

    if (!ALLOWED_TYPES[file.type]) {
        throw new Error("Only JPG, PNG, WEBP and GIF images are allowed.");
    }

    if (file.size > MAX_FILE_SIZE) {
        throw new Error("Image size must be less than 5 MB.");
    }

    const extension = ALLOWED_TYPES[file.type];
    const path = `${folder}/${crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type,
        });

    if (error) {
        throw new Error(error.message);
    }

    const { data } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(path);

    return {
        url: data.publicUrl,
        path,
    };
}

// Extract storage path from an existing public URL
function getStoragePath(url) {
    if (!url) return null;

    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const index = url.indexOf(marker);

    if (index === -1) return null;

    return decodeURIComponent(
        url.slice(index + marker.length).split("?")[0]
    );
}

export async function updateProduct(formData) {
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
        throw new Error("Product ID is missing.");
    }

    // Fetch existing product images
    const { data: existingProduct, error: fetchError } = await supabase
        .from("products")
        .select("id, thumbnail_url, cover_image_url")
        .eq("id", id)
        .single();

    if (fetchError || !existingProduct) {
        throw new Error("Product not found.");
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

    const thumbnailFile = formData.get("thumbnail");
    const coverFile = formData.get("cover_image");

    let newThumbnail = null;
    let newCover = null;

    try {
        // Upload only when a new image is selected
        if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
            newThumbnail = await uploadImage(
                supabase,
                thumbnailFile,
                "thumbnails"
            );

            product.thumbnail_url = newThumbnail.url;
        }

        if (coverFile instanceof File && coverFile.size > 0) {
            newCover = await uploadImage(
                supabase,
                coverFile,
                "covers"
            );

            product.cover_image_url = newCover.url;
        }

        // Update product details
        const { error: updateError } = await supabase
            .from("products")
            .update(product)
            .eq("id", id);

        if (updateError) {
            throw new Error(updateError.message);
        }

    } catch (error) {
        // Remove newly uploaded files if update fails
        const uploadedPaths = [
            newThumbnail?.path,
            newCover?.path,
        ].filter(Boolean);

        if (uploadedPaths.length > 0) {
            await supabase.storage
                .from(BUCKET)
                .remove(uploadedPaths);
        }

        throw new Error(error.message || "Unable to update product.");
    }

    // Delete old images only after successful database update
    const oldPaths = [];

    if (newThumbnail) {
        const oldPath = getStoragePath(existingProduct.thumbnail_url);
        if (oldPath) oldPaths.push(oldPath);
    }

    if (newCover) {
        const oldPath = getStoragePath(existingProduct.cover_image_url);
        if (oldPath) oldPaths.push(oldPath);
    }

    if (oldPaths.length > 0) {
        const { error: deleteError } = await supabase.storage
            .from(BUCKET)
            .remove(oldPaths);

        if (deleteError) {
            console.error("Old image cleanup failed:", deleteError.message);
        }
    }

    redirect("/admin");
}
