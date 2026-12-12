
export default function ProductDetails({ product }) {
    const faqs = Array.isArray(product.faqs)
        ? product.faqs
        : [];

    return (
        <section
            id="details"
            className="py-24 px-6 scroll-mt-10"
        >
            <div className="max-w-4xl mx-auto">

                <div className="text-center mb-16">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-[#998675] mb-4">
                        Good to know
                    </p>

                    <h2 className="font-serif text-4xl md:text-5xl">
                        Frequently Asked Questions
                    </h2>
                </div>

                {faqs.length > 0 ? (
                    <div className="space-y-0">

                        {faqs.map((faq, index) => (
                            <div
                                key={index}
                                className={`grid md:grid-cols-2 gap-4 py-10 border-b border-[#D8D0C5] ${index % 2 === 1 ? "md:pl-16" : ""
                                    }`}
                            >
                                <h3 className="font-serif text-2xl">
                                    {faq.question}
                                </h3>

                                <p className="text-sm leading-7 text-[#81776D]">
                                    {faq.answer}
                                </p>
                            </div>
                        ))}

                    </div>
                ) : (
                    <p className="text-center text-sm text-[#81776D]">
                        More product information coming soon.
                    </p>
                )}

                <div className="mt-14 text-center">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#998675]">
                        Product format
                    </p>

                    <p className="font-serif text-2xl mt-3">
                        {product.format}
                    </p>

                    <p className="text-xs text-[#81776D] mt-2">
                        {product.delivery}
                    </p>
                </div>

            </div>
        </section>
    );
}
