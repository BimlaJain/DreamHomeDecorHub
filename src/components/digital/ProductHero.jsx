
export default function ProductHero({ product }) {
    const heroImage =
        product.cover_image_url ||
        product.thumbnail_url;

    return (
        <section className="min-h-[620px] flex items-center px-6 md:px-16 lg:px-24 py-16">

            <div className="max-w-7xl mx-auto w-full grid md:grid-cols-2 gap-12 items-center">

                <div className="max-w-lg">

                    <p className="uppercase tracking-[0.3em] text-[10px] mb-8 text-[#8A7968]">
                        {product.category}
                    </p>

                    <h1 className="font-serif text-5xl md:text-6xl leading-[1.08] mb-5">
                        {product.title}
                    </h1>

                    <p className="font-serif italic text-3xl text-[#88796C] mb-7">
                        {product.subtitle}
                    </p>

                    <p className="text-sm leading-8 text-[#756D64] mb-8">
                        {product.description}
                    </p>

                    <div className="flex items-center gap-4 mb-8">
                        <span className="text-2xl font-serif">
                            ${Number(product.price).toFixed(2)}
                        </span>

                        {product.old_price > 0 && (
                            <span className="line-through text-sm text-[#A49A8F]">
                                ${Number(product.old_price).toFixed(2)}
                            </span>
                        )}
                    </div>

                    <a
                        href="#purchase"
                        className="inline-block bg-[#29251F] text-white px-9 py-4 text-xs uppercase tracking-[0.2em] hover:bg-[#66594C] transition"
                    >
                        Shop Now
                    </a>

                    <p className="mt-5 text-[10px] tracking-widest uppercase text-[#94897D]">
                        Instant Digital Download
                    </p>

                </div>

                <div className="flex justify-center md:justify-end">
                    <div className="w-full max-w-[520px] aspect-[4/3] bg-[#E9E2D8] p-5 md:p-8 flex items-center justify-center">

                        {heroImage ? (
                            <img
                                src={heroImage}
                                alt={product.title}
                                className="w-full h-full object-contain"
                            />
                        ) : (
                            <p className="text-sm text-[#8A7968]">
                                No Product Image
                            </p>
                        )}

                    </div>
                </div>

            </div>
        </section>
    );
}
