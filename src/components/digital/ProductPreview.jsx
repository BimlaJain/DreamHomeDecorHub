
export default function ProductPreview({ product }) {
    const gallery = (() => {
        try {
            const value = product.gallery;

            if (Array.isArray(value)) return value;

            if (typeof value === "string") {
                const parsed = JSON.parse(value);
                return Array.isArray(parsed) ? parsed : [];
            }

            return [];
        } catch {
            return [];
        }
    })();

    return (
        <section
            id="preview"
            className="py-24 px-6 text-center scroll-mt-10"
        >
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#998675] mb-4">
                Explore the collection
            </p>

            <h2 className="font-serif text-4xl md:text-5xl mb-5">
                A closer look
            </h2>

            <p className="text-sm text-[#82786D] max-w-lg mx-auto leading-7 mb-14">
                Take a look inside and discover all the little details
                thoughtfully created for you.
            </p>

            {gallery.length > 0 ? (
                <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">

                    {gallery.map((image, index) => {
                        const imageUrl =
                            typeof image === "string"
                                ? image
                                : image.url;

                        if (!imageUrl) return null;

                        return (
                            <div
                                key={image.path || imageUrl || index}
                                className="bg-[#EEE8DF] p-5 aspect-[4/5] flex items-center justify-center"
                            >
                                <img
                                    src={imageUrl}
                                    alt={`${product.title} preview ${index + 1}`}
                                    className="w-full h-full object-contain"
                                />
                            </div>
                        );
                    })}

                </div>
            ) : (
                <p className="text-sm text-[#82786D]">
                    Product previews coming soon.
                </p>
            )}
        </section>
    );
}
