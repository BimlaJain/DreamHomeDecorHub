
import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { updateProduct } from "./actions";

export default async function EditProductPage({ params }) {
    const { id } = await params;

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

    // Fetch product
    const { data: product, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .single();

    if (error || !product) {
        notFound();
    }

    return (
        <main className="min-h-screen bg-[#FAF6F1] p-6 md:p-10">
            <div className="mx-auto max-w-3xl">

                <p className="text-sm uppercase tracking-[0.2em] text-[#8C603A]">
                    Styled by Vimal
                </p>

                <h1 className="mt-3 mb-2 font-serif text-4xl text-[#29251F]">
                    Edit Product
                </h1>

                <p className="mb-8 text-sm text-gray-500">
                    Update your digital product details.
                </p>

                <form
                    action={updateProduct}
                    encType="multipart/form-data"
                    className="space-y-5 rounded-xl bg-white p-6 shadow-sm"
                >
                    <input
                        type="hidden"
                        name="id"
                        value={product.id}
                    />

                    <div>
                        <label className="mb-2 block font-medium">
                            Product Title
                        </label>
                        <input
                            name="title"
                            defaultValue={product.title}
                            required
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Slug
                        </label>
                        <input
                            name="slug"
                            defaultValue={product.slug}
                            required
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Subtitle
                        </label>
                        <input
                            name="subtitle"
                            defaultValue={product.subtitle || ""}
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Description
                        </label>
                        <textarea
                            name="description"
                            defaultValue={product.description}
                            required
                            rows={5}
                            className="w-full rounded-lg border p-3"
                        />
                    </div>
                    <div>
                        <label className="mb-2 block font-medium">
                            Thumbnail Image
                        </label>

                        {product.thumbnail_url && (
                            <div className="mb-3">
                                <img
                                    src={product.thumbnail_url}
                                    alt="Product thumbnail"
                                    className="h-32 w-32 rounded-lg border object-cover"
                                />
                                <p className="mt-1 text-xs text-gray-400">
                                    Current thumbnail
                                </p>
                            </div>
                        )}

                        <input
                            type="file"
                            name="thumbnail"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            className="w-full rounded-lg border p-3"
                        />

                        <p className="mt-1 text-xs text-gray-400">
                            Leave empty to keep the existing thumbnail. Max 5 MB.
                        </p>
                    </div>
                    <div>
                        <label className="mb-2 block font-medium">
                            Cover Image
                        </label>

                        {product.cover_image_url && (
                            <div className="mb-3">
                                <img
                                    src={product.cover_image_url}
                                    alt="Product cover"
                                    className="h-48 w-full rounded-lg border object-cover"
                                />
                                <p className="mt-1 text-xs text-gray-400">
                                    Current cover image
                                </p>
                            </div>
                        )}

                        <input
                            type="file"
                            name="cover_image"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            className="w-full rounded-lg border p-3"
                        />

                        <p className="mt-1 text-xs text-gray-400">
                            Leave empty to keep the existing cover image. Max 5 MB.
                        </p>
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Category
                        </label>
                        <input
                            name="category"
                            defaultValue={product.category}
                            required
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-2 block font-medium">
                                Price
                            </label>
                            <input
                                name="price"
                                type="number"
                                min="0"
                                step="0.01"
                                defaultValue={product.price}
                                required
                                className="w-full rounded-lg border p-3"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block font-medium">
                                Old Price
                            </label>
                            <input
                                name="old_price"
                                type="number"
                                min="0"
                                step="0.01"
                                defaultValue={product.old_price ?? 0}
                                required
                                className="w-full rounded-lg border p-3"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-2 block font-medium">
                                Currency
                            </label>
                            <select
                                name="currency"
                                defaultValue={product.currency || "USD"}
                                className="w-full rounded-lg border p-3"
                            >
                                <option value="USD">USD</option>
                                <option value="INR">INR</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block font-medium">
                                Format
                            </label>
                            <select
                                name="format"
                                defaultValue={product.format || "PDF"}
                                className="w-full rounded-lg border p-3"
                            >
                                <option value="PDF">PDF</option>
                                <option value="ZIP">ZIP</option>
                                <option value="PNG">PNG</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 pt-4 sm:flex-row">
                        <button
                            type="submit"
                            className="rounded-lg bg-[#29251F] px-6 py-3 font-semibold text-white hover:bg-[#8C603A] transition"
                        >
                            Update Product
                        </button>

                        <a
                            href="/admin"
                            className="rounded-lg border px-6 py-3 text-center font-medium text-gray-600 hover:bg-gray-50"
                        >
                            Cancel
                        </a>
                    </div>
                </form>
            </div>
        </main>
    );
}
