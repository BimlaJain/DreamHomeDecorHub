
"use client";

import { archiveProduct } from "./actions";

export default function DeleteProductButton({ productId }) {
    return (
        <form
            action={archiveProduct}
            onSubmit={(event) => {
                const confirmed = window.confirm(
                    "Are you sure you want to archive this product?"
                );

                if (!confirmed) {
                    event.preventDefault();
                }
            }}
        >
            <input
                type="hidden"
                name="id"
                value={productId}
            />

            <button
                type="submit"
                className="rounded-lg border border-red-200 px-4 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50"
            >
                Archive
            </button>
        </form>
    );
}
