
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const IMAGE_BUCKET = "product-images";
const PDF_BUCKET = "product-files";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_PDF_SIZE = 50 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
};

function getText(formData, name) {
    return formData.get(name)?.toString().trim() || "";
}

async function uploadProductImage(supabase, file, folder) {
    if (!file || file.size === 0) {
        return null;
    }

    const extension = ALLOWED_IMAGE_TYPES[file.type];

    if (!extension) {
        throw new Error("Only JPG, PNG, WEBP and GIF images are allowed.");
    }

    if (file.size > MAX_IMAGE_SIZE) {
        throw new Error("Image size must be less than 5 MB.");
    }

    const filePath = `${folder}/${crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(filePath, file, {
            contentType: file.type,
            cacheControl: "3600",
            upsert: false,
        });

    if (error) {
        console.error("IMAGE UPLOAD ERROR:", error);
        throw new Error(error.message);
    }

    const { data } = supabase.storage
        .from(IMAGE_BUCKET)
        .getPublicUrl(filePath);

    return {
        url: data.publicUrl,
        path: filePath,
    };
}

async function uploadProductPdf(supabase, file, slug) {
    if (!file || file.size === 0) {
        return null;
    }

    if (
        file.type !== "application/pdf" ||
        !file.name.toLowerCase().endsWith(".pdf")
    ) {
        throw new Error("Only PDF files are allowed.");
    }

    if (file.size > MAX_PDF_SIZE) {
        throw new Error("PDF size must be less than 50 MB.");
    }

    const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, "-");
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

    const filePath = `${safeSlug}/${safeFileName}`;

    const { error } = await supabase.storage
        .from(PDF_BUCKET)
        .upload(filePath, file, {
            contentType: "application/pdf",
            cacheControl: "3600",
            upsert: false,
        });

    if (error) {
        console.error("PDF UPLOAD ERROR:", error);
        throw new Error(error.message);
    }

    return filePath;
}

export async function createProduct(formData) {
    const supabase = await createClient();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    const {
        data: { session },
    } = await supabase.auth.getSession();

    let jwtEmail = null;
    let jwtRole = null;

    if (session?.access_token) {
        const payload = JSON.parse(
            Buffer.from(
                session.access_token.split(".")[1],
                "base64url"
            ).toString()
        );

        jwtEmail = payload.email;
        jwtRole = payload.role;
    }

    console.log("USER EMAIL:", user?.email);
    console.log("JWT EMAIL:", jwtEmail);
    console.log("ADMIN EMAIL:", process.env.ADMIN_EMAIL);
    console.log("AUTH ERROR:", authError);
    console.log("USER ID:", user?.id);
    console.log("SESSION USER ID:", session?.user?.id);
    console.log("JWT ROLE:", jwtRole);

    // Verify logged-in user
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

    const product = {
        title: getText(formData, "title"),
        slug: getText(formData, "slug"),
        subtitle: getText(formData, "subtitle"),
        description: getText(formData, "description"),
        category: getText(formData, "category"),
        price: Number(formData.get("price")),
        old_price: Number(formData.get("old_price")),
        currency: getText(formData, "currency") || "USD",
        format: getText(formData, "format") || "PDF",
        delivery: "Instant digital download",
        status: "draft",
    };

    const pdfFile = formData.get("product_pdf");

    if (
        product.format === "PDF" &&
        (!pdfFile || pdfFile.size === 0)
    ) {
        throw new Error("Please upload the product PDF.");
    }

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

    const uploadedImagePaths = [];
    let uploadedPdfPath = null;

    let currentStep = "Starting product creation";

    try {
        // Upload thumbnail
        currentStep = "Thumbnail upload";

        const thumbnail = await uploadProductImage(
            supabase,
            formData.get("thumbnail"),
            "thumbnails"
        );

        if (thumbnail) {
            uploadedImagePaths.push(thumbnail.path);
        }

        // Upload cover image
        currentStep = "Cover image upload";

        const coverImage = await uploadProductImage(
            supabase,
            formData.get("cover_image"),
            "covers"
        );

        if (coverImage) {
            uploadedImagePaths.push(coverImage.path);
        }

        // Upload gallery images
        currentStep = "Gallery images upload";

        const galleryFiles = formData
            .getAll("gallery_images")
            .filter((file) => file instanceof File && file.size > 0);

        const gallery = [];

        for (const file of galleryFiles) {
            const uploadedImage = await uploadProductImage(
                supabase,
                file,
                "gallery"
            );

            if (uploadedImage) {
                uploadedImagePaths.push(uploadedImage.path);

                gallery.push({
                    url: uploadedImage.url,
                    path: uploadedImage.path,
                });
            }
        }

        // Upload private PDF
        currentStep = "PDF upload";

        uploadedPdfPath = await uploadProductPdf(
            supabase,
            formData.get("product_pdf"),
            product.slug
        );

        // Read features
        currentStep = "Reading product features";

        const features = formData
            .getAll("feature")
            .map((feature) => feature.toString().trim())
            .filter(Boolean);

        // Read FAQs
        const questions = formData.getAll("faq_question");
        const answers = formData.getAll("faq_answer");

        const faqs = questions
            .map((question, index) => ({
                question: question.toString().trim(),
                answer: answers[index]?.toString().trim() || "",
            }))
            .filter((faq) => faq.question && faq.answer);

        // Save product
        currentStep = "Products table insert";

        const productData = {
            ...product,
            thumbnail_url: thumbnail?.url || null,
            cover_image_url: coverImage?.url || null,
            gallery,
            features,
            faqs,
            storage_path: uploadedPdfPath,
        };

        console.log("PRODUCT INSERT DATA:", {
            ...productData,
            storage_path: uploadedPdfPath ? "[PDF PATH PRESENT]" : null,
        });

        const { data: insertedProduct, error } = await supabase
            .from("products")
            .insert(productData)
            .select("id, title, slug")
            .single();

        if (error) {
            console.error("PRODUCT INSERT ERROR:", {
                message: error.message,
                code: error.code,
                details: error.details,
                hint: error.hint,
            });

            throw new Error(error.message);
        }

        console.log("PRODUCT CREATED SUCCESSFULLY:", insertedProduct);

    } catch (error) {
        console.error("FAILED AT:", currentStep);
        console.error("ACTUAL ERROR:", error);

        // Clean up uploaded images
        if (uploadedImagePaths.length > 0) {
            const { error: imageCleanupError } = await supabase.storage
                .from(IMAGE_BUCKET)
                .remove(uploadedImagePaths);

            if (imageCleanupError) {
                console.error("IMAGE CLEANUP ERROR:", imageCleanupError);
            }
        }

        // Clean up uploaded PDF
        if (uploadedPdfPath) {
            const { error: pdfCleanupError } = await supabase.storage
                .from(PDF_BUCKET)
                .remove([uploadedPdfPath]);

            if (pdfCleanupError) {
                console.error("PDF CLEANUP ERROR:", pdfCleanupError);
            }
        }

        throw new Error(
            `${currentStep} failed: ${error.message || "Unable to create product."}`
        );
    }

    revalidatePath("/admin");
    revalidatePath("/");

    redirect("/admin");
}
