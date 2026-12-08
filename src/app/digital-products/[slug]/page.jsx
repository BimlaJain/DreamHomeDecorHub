
import { notFound } from "next/navigation";
import {
    products,
    getProductBySlug,
} from "@/data/products/Index";

import ProductPageTemplate from "@/components/digital/ProductPageTemplate";

export function generateStaticParams() {
    return products.map((product) => ({
        slug: product.slug,
    }));
}

export default async function DigitalProductPage({ params }) {
    const { slug } = await params;

    const product = getProductBySlug(slug);

    if (!product) {
        notFound();
    }

    return <ProductPageTemplate product={product} />;
}
