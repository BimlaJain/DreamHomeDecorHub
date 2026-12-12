
import { createProduct } from "./actions";
import ProductImageFields from "./product-image-fields";

export default function NewProductPage() {
    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-3xl">

                <h1 className="mb-2 text-2xl font-bold text-gray-900">
                    Add New Product
                </h1>

                <p className="mb-8 text-sm text-gray-500">
                    Create a new digital product.
                </p>

                <form
                    action={createProduct}
                    encType="multipart/form-data"
                    className="space-y-5 rounded-xl border bg-white p-6"
                >
                    <div>
                        <label className="mb-2 block font-medium">
                            Product Title
                        </label>
                        <input
                            name="title"
                            required
                            className="w-full rounded-lg border p-3"
                            placeholder="Enter product title"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Slug
                        </label>
                        <input
                            name="slug"
                            required
                            className="w-full rounded-lg border p-3"
                            placeholder="product-slug"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Subtitle
                        </label>
                        <input
                            name="subtitle"
                            className="w-full rounded-lg border p-3"
                            placeholder="Enter subtitle"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Description
                        </label>
                        <textarea
                            name="description"
                            required
                            rows={5}
                            className="w-full rounded-lg border p-3"
                            placeholder="Product description"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium">
                            Category
                        </label>
                        <input
                            name="category"
                            required
                            className="w-full rounded-lg border p-3"
                            placeholder="Digital Planner"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-2 block font-medium">
                                Price
                            </label>
                            <input
                                name="price"
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                className="w-full rounded-lg border p-3"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block font-medium">
                                Old Price
                            </label>
                            <input
                                name="old_price"
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                className="w-full rounded-lg border p-3"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-2 block font-medium">
                                Currency
                            </label>
                            <select
                                name="currency"
                                className="w-full rounded-lg border p-3"
                            >
                                <option value="USD">USD</option>
                                <option value="INR">INR</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block font-medium">
                                Format
                            </label>
                            <select
                                name="format"
                                className="w-full rounded-lg border p-3"
                            >
                                <option value="PDF">PDF</option>
                                <option value="ZIP">ZIP</option>
                                <option value="PNG">PNG</option>
                            </select>
                        </div>
                    </div>

                    {/* Product Image Upload */}
                    <ProductImageFields />
                    {/* Product PDF Upload */}
                    <div>
                        <label className="mb-2 block font-medium">
                            Product PDF
                        </label>

                        <input
                            type="file"
                            name="product_pdf"
                            accept="application/pdf"
                            required
                            className="w-full rounded-lg border p-3"
                        />

                        <p className="mt-1 text-xs text-gray-500">
                            Upload your digital product PDF (Max 50 MB).
                        </p>
                    </div>

                    <button
                        type="submit"
                        className="w-full rounded-lg bg-black px-6 py-3 font-semibold text-white hover:bg-gray-800"
                    >
                        Create Product
                    </button>
                </form>
            </div>
        </div>
    );
}
