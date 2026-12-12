
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

import ProductPageTemplate from "@/components/digital/ProductPageTemplate";

export const dynamic = "force-dynamic";

export default async function DigitalProductPage({ params }) {
    const { slug } = await params;

    const supabase = await createClient();

    const { data: product, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .single();

    if (error || !product) {
        notFound();
    }

    return <ProductPageTemplate product={product} />;
}
