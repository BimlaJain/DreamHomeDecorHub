
import ProductHero from "./ProductHero";
import ProductNavigation from "./ProductNavigation";
import ProductPreview from "./ProductPreview";
import ProductContents from "./ProductContents";
import ProductDetails from "./ProductDetails";
import PurchaseCheckout from "./PurchaseCheckout";

import Footer from "../home-page/Footer";
import Header from "../home-page/Header";

export default function ProductPageTemplate({ product }) {
    return (
        <main className="bg-[#F8F5EF] text-[#29251F]">
            <Header />

            {/* Product Hero */}
            <ProductHero product={product} />

            {/* Navigation */}
            <ProductNavigation />

            {/* Product Preview */}
            <ProductPreview product={product} />

            {/* What's Included */}
            <ProductContents product={product} />

            {/* Product Details */}
            <ProductDetails product={product} />

            {/* Purchase Section */}
            <section
                id="purchase"
                className="px-6 py-24 text-center bg-[#F1ECE3]"
            >
                <p className="text-xs uppercase tracking-[0.3em] mb-4">
                    A little something special
                </p>

                <h2 className="font-serif text-4xl md:text-6xl mb-6">
                    Ready to make it yours?
                </h2>

                <p className="max-w-xl mx-auto text-sm leading-7 text-[#777067] mb-8">
                    Bring a little more beauty and joy into your everyday moments.
                </p>

                <p className="inline-block bg-[#29251F] text-white px-10 py-4 text-xs uppercase tracking-[0.2em] mb-8">
                    ${Number(product.price).toFixed(2)}
                </p>

                <PurchaseCheckout product={product} />
            </section>

            <Footer />
        </main>
    );
}
