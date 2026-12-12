
export default function ProductContents({ product }) {
    const features = Array.isArray(product.features)
        ? product.features
        : [];

    return (
        <section
            id="contents"
            className="bg-[#F0EBE2] px-6 py-24 scroll-mt-10"
        >
            <div className="max-w-5xl mx-auto">

                <div className="text-center mb-14">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-[#998675] mb-4">
                        Thoughtfully created
                    </p>

                    <h2 className="font-serif text-4xl md:text-5xl">
                        Everything you need
                    </h2>

                    <p className="text-sm text-[#82786D] mt-5">
                        All the little details that make this product special.
                    </p>
                </div>

                {features.length > 0 ? (
                    <div className="grid sm:grid-cols-2 gap-x-16 gap-y-8">

                        {features.map((feature, index) => (
                            <div
                                key={index}
                                className="border-b border-[#D7CFC3] pb-5 flex gap-5"
                            >
                                <span className="font-serif text-sm text-[#A08B75]">
                                    {String(index + 1).padStart(2, "0")}
                                </span>

                                <p className="text-sm text-[#514A42]">
                                    {feature}
                                </p>
                            </div>
                        ))}

                    </div>
                ) : (
                    <p className="text-center text-sm text-[#82786D]">
                        Product features coming soon.
                    </p>
                )}

            </div>
        </section>
    );
}
