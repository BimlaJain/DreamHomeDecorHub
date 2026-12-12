
import Link from "next/link";
import Image from "next/image";

import { createClient } from "@/lib/supabase/server";

import Header from "@/components/home-page/Header";
import Footer from "@/components/home-page/Footer";

export default async function DigitalProducts() {
    const supabase = await createClient();

    const { data: products, error } = await supabase
        .from("products")
        .select("*")
        .eq("status", "published")
        .order("created_at", { ascending: false });

    if (error) {
        throw new Error(error.message);
    }

    return (
        <main className="bg-[#F8F5EF] text-[#29251F] min-h-screen">

            <Header />

            {/* Hero Section */}
            <section className="px-6 py-24 md:py-32 text-center">
                <p className="text-xs uppercase tracking-[0.35em] mb-5 text-[#8B7D6B]">
                    Styled by Vimal
                </p>

                <h1 className="font-serif text-5xl md:text-7xl mb-6">
                    Thoughtfully Made,
                    <br />
                    Beautifully Yours.
                </h1>

                <p className="max-w-xl mx-auto text-sm md:text-base leading-7 text-[#777067]">
                    Discover thoughtfully designed digital products
                    created to bring more beauty, creativity and
                    organization into your everyday life.
                </p>
            </section>

            {/* Products Section */}
            <section className="px-6 md:px-12 lg:px-20 pb-28">

                <div className="flex items-center justify-between mb-10 border-b border-[#DDD5C9] pb-5">
                    <div>
                        <p className="text-xs uppercase tracking-[0.25em] text-[#8B7D6B] mb-2">
                            The Collection
                        </p>

                        <h2 className="font-serif text-3xl md:text-4xl">
                            Digital Products
                        </h2>
                    </div>

                    <p className="text-xs text-[#777067]">
                        {products?.length || 0} Products
                    </p>
                </div>

                {products && products.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-14">

                        {products.map((product) => {
                            const productImage =
                                product.thumbnail_url ||
                                product.cover_image_url;

                            return (
                                <Link
                                    href={`/digital-products/${product.slug}`}
                                    key={product.id}
                                    className="group block"
                                >

                                    {/* Product Image */}
                                    <div className="relative aspect-[4/5] overflow-hidden bg-[#EEE8DE] mb-6">

                                        {productImage ? (
                                            <Image
                                                src={productImage}
                                                alt={product.title}
                                                fill
                                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-sm text-[#8B7D6B]">
                                                No Image Available
                                            </div>
                                        )}

                                        <span className="absolute top-4 left-4 bg-[#F8F5EF] px-4 py-2 text-[10px] uppercase tracking-widest">
                                            Digital Download
                                        </span>

                                    </div>

                                    {/* Product Information */}
                                    <div className="space-y-3">

                                        <p className="text-[10px] uppercase tracking-[0.25em] text-[#9A8976]">
                                            {product.category}
                                        </p>

                                        <h3 className="font-serif text-2xl group-hover:text-[#8B7560] transition-colors">
                                            {product.title}
                                        </h3>

                                        <p className="text-sm text-[#777067] leading-6 line-clamp-2">
                                            {product.subtitle}
                                        </p>

                                        <div className="flex items-center gap-3 pt-2">

                                            <span className="text-base font-medium">
                                                {product.currency} {product.price}
                                            </span>

                                            {product.old_price > 0 && (
                                                <span className="text-sm text-[#A49A8E] line-through">
                                                    {product.currency} {product.old_price}
                                                </span>
                                            )}

                                        </div>

                                        <div className="pt-3">
                                            <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] border-b border-[#29251F] pb-1 group-hover:gap-4 transition-all">
                                                Explore Product
                                                <span>→</span>
                                            </span>
                                        </div>

                                    </div>

                                </Link>
                            );
                        })}

                    </div>
                ) : (
                    <div className="text-center py-20">
                        <p className="font-serif text-2xl">
                            Something beautiful is coming soon.
                        </p>
                    </div>
                )}

            </section>

            <Footer />

        </main>
    );
}
