
import Link from "next/link";
import DeleteProductButton from "./products/delete-product-button";
import {
    changeProductStatus,
    restoreProduct
} from "./products/actions";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboard() {
    const supabase = await createClient();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        redirect("/admin/login");
    }

    if (
        !process.env.ADMIN_EMAIL ||
        user.email !== process.env.ADMIN_EMAIL
    ) {
        redirect("/");
    }

    // Fetch products from Supabase
    const {
        data: products,
        error: productsError,
    } = await supabase
        .from("products")
        .select(`
        id,
        title,
        slug,
        price,
        old_price,
        currency,
        status,
        thumbnail_url,
        cover_image_url
    `)
        .order("title", { ascending: true });

    return (
        <main className="min-h-screen bg-[#FAF6F1] p-6 md:p-10">
            <div className="mx-auto max-w-7xl">

                <header className="mb-10">
                    <p className="text-sm uppercase tracking-[0.2em] text-[#8C603A]">
                        Styled by Vimal
                    </p>

                    <h1 className="mt-3 font-serif text-4xl text-[#29251F]">
                        Admin Dashboard
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Welcome, {user.email}
                    </p>
                </header>

                <section className="mb-8 grid gap-5 sm:grid-cols-2">
                    <div className="rounded-xl bg-white p-6 shadow-sm">
                        <p className="text-sm text-gray-500">
                            Total Products
                        </p>
                        <h2 className="mt-2 text-3xl font-semibold">
                            {products?.length ?? 0}
                        </h2>
                    </div>

                    <div className="rounded-xl bg-white p-6 shadow-sm">
                        <p className="text-sm text-gray-500">
                            Draft Products
                        </p>
                        <h2 className="mt-2 text-3xl font-semibold">
                            {products?.filter(
                                (product) => product.status === "draft"
                            ).length ?? 0}
                        </h2>
                    </div>
                </section>

                <section className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="mb-6">
                        <h2 className="text-xl font-semibold">
                            Your Products
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                            Products stored in your Supabase database.
                        </p>
                    </div>

                    {productsError ? (
                        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
                            Unable to load products: {productsError.message}
                        </p>
                    ) : products?.length === 0 ? (
                        <p className="py-8 text-center text-gray-500">
                            No products found.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">

                                <thead className="border-b text-gray-500">
                                    <tr>
                                        <th className="p-4">Product</th>
                                        <th className="p-4">Price</th>
                                                <th className="p-4">Old Price</th>
                                                <th className="p-4">Image</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4">Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {products?.map((product) => (
                                        <tr
                                            key={product.id}
                                            className="border-b last:border-0"
                                        >
                                            <td className="p-4">
                                                <p className="font-medium text-[#29251F]">
                                                    {product.title}
                                                </p>
                                                <p className="mt-1 text-xs text-gray-400">
                                                    {product.slug}
                                                </p>
                                            </td>

                                            <td className="p-4">
                                                {product.currency === "USD" ? "$" : product.currency}
                                                {product.price}
                                            </td>

                                            <td className="p-4">
                                                {product.currency === "USD" ? "$" : product.currency}
                                                {product.old_price ?? "-"}
                                            </td>
                                            <td className="p-4">
                                                {product.thumbnail_url ? (
                                                    <img
                                                        src={product.thumbnail_url}
                                                        alt={product.title}
                                                        className="h-16 w-16 rounded-lg object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                                                        No Image
                                                    </div>
                                                )}
                                            </td>

                                            <td className="p-4">
                                                <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs text-yellow-800">
                                                    {product.status}
                                                </span>
                                            </td>

                                            <td className="p-4">
                                                <div className="flex items-center gap-2">
                                                    <Link
                                                        href={`/admin/products/${product.id}/edit`}
                                                        className="rounded-lg border border-[#8C603A] px-4 py-2 text-xs font-medium text-[#8C603A] hover:bg-[#8C603A] hover:text-white transition"
                                                    >
                                                        Edit
                                                    </Link>
                                                    {product.status !== "archived" && (
                                                        <form action={changeProductStatus}>
                                                            <input
                                                                type="hidden"
                                                                name="id"
                                                                value={product.id}
                                                            />

                                                            <input
                                                                type="hidden"
                                                                name="status"
                                                                value={
                                                                    product.status === "published"
                                                                        ? "draft"
                                                                        : "published"
                                                                }
                                                            />

                                                            <button
                                                                type="submit"
                                                                className={`rounded-lg px-4 py-2 text-xs font-medium transition ${product.status === "published"
                                                                    ? "border border-yellow-300 text-yellow-700 hover:bg-yellow-50"
                                                                    : "bg-green-600 text-white hover:bg-green-700"
                                                                    }`}
                                                            >
                                                                {product.status === "published"
                                                                    ? "Unpublish"
                                                                    : "Publish"}
                                                            </button>
                                                        </form>
                                                    )}

                                                    {product.status === "archived" && (
                                                        <form action={restoreProduct}>
                                                            <input
                                                                type="hidden"
                                                                name="id"
                                                                value={product.id}
                                                            />

                                                            <button
                                                                type="submit"
                                                                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                                                            >
                                                                Restore
                                                            </button>
                                                        </form>
                                                    )}

                                                    <DeleteProductButton productId={product.id} />
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>
                    )}
                </section>

            </div>
        </main>
    );
}
