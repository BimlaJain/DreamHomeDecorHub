
"use client";

import { useEffect, useState } from "react";

function ImageInput({ label, name }) {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!file) {
            setPreview("");
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        setPreview(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    function handleChange(e) {
        const selectedFile = e.target.files?.[0];
        setError("");

        if (!selectedFile) return;

        if (!selectedFile.type.startsWith("image/")) {
            setError("Please select a valid image.");
            e.target.value = "";
            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            e.target.value = "";
            return;
        }

        setFile(selectedFile);
    }

    function removeImage() {
        setFile(null);
        setError("");

        const input = document.getElementById(name);
        if (input) input.value = "";
    }

    return (
        <div>
            <label className="mb-2 block font-medium">
                {label}
            </label>

            <input
                id={name}
                type="file"
                name={name}
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleChange}
                className="w-full rounded-lg border p-3"
            />

            {error && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
            )}

            {preview && (
                <div className="mt-4">
                    <img
                        src={preview}
                        alt={`${label} preview`}
                        className="h-48 w-full rounded-lg border bg-gray-50 object-contain"
                    />

                    <button
                        type="button"
                        onClick={removeImage}
                        className="mt-2 rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                        Remove Image
                    </button>
                </div>
            )}
        </div>
    );
}

export default function ProductImageFields() {
    const [galleryFiles, setGalleryFiles] = useState([]);
    const [galleryPreviews, setGalleryPreviews] = useState([]);
    const [galleryError, setGalleryError] = useState("");

    const [features, setFeatures] = useState([""]);
    const [faqs, setFaqs] = useState([
        { question: "", answer: "" },
    ]);

    const [pdfName, setPdfName] = useState("");
    const [pdfError, setPdfError] = useState("");

    useEffect(() => {
        const urls = galleryFiles.map((file) =>
            URL.createObjectURL(file)
        );

        setGalleryPreviews(urls);

        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [galleryFiles]);

    function handleGalleryChange(e) {
        const files = Array.from(e.target.files || []);
        setGalleryError("");

        const invalidFile = files.find(
            (file) =>
                !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) ||
                file.size > 5 * 1024 * 1024
        );

        if (invalidFile) {
            setGalleryError(
                "Gallery images must be JPG, PNG, WEBP or GIF and under 5 MB each."
            );
            e.target.value = "";
            setGalleryFiles([]);
            return;
        }

        setGalleryFiles(files);
    }

    function removeGalleryImage(index) {
        const updatedFiles = galleryFiles.filter((_, i) => i !== index);

        setGalleryFiles(updatedFiles);

        const input = document.getElementById("gallery_images");

        if (input) {
            const dataTransfer = new DataTransfer();

            updatedFiles.forEach((file) => {
                dataTransfer.items.add(file);
            });

            input.files = dataTransfer.files;
        }
    }

    function handlePdfChange(e) {
        const file = e.target.files?.[0];
        setPdfError("");
        setPdfName("");

        if (!file) return;

        if (file.type !== "application/pdf") {
            setPdfError("Please select a PDF file.");
            e.target.value = "";
            return;
        }

        if (file.size > 50 * 1024 * 1024) {
            setPdfError("PDF size must be less than 50 MB.");
            e.target.value = "";
            return;
        }

        setPdfName(file.name);
    }

    function updateFeature(index, value) {
        setFeatures((current) =>
            current.map((feature, i) =>
                i === index ? value : feature
            )
        );
    }

    function updateFaq(index, field, value) {
        setFaqs((current) =>
            current.map((faq, i) =>
                i === index ? { ...faq, [field]: value } : faq
            )
        );
    }

    return (
        <div className="space-y-8 rounded-xl border border-gray-200 p-5">

            {/* Product Images */}
            <section className="space-y-6">
                <div>
                    <h2 className="text-lg font-semibold">
                        Product Images
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Upload thumbnail and cover image. Maximum 5 MB each.
                    </p>
                </div>

                <ImageInput
                    label="Product Thumbnail"
                    name="thumbnail"
                />

                <ImageInput
                    label="Product Cover Image"
                    name="cover_image"
                />
            </section>

            <hr />

            {/* PDF Upload */}
            <section>
                <h2 className="mb-2 text-lg font-semibold">
                    PDF Upload
                </h2>

                <p className="mb-3 text-sm text-gray-500">
                    Upload the digital product PDF. Maximum size: 50 MB.
                </p>

                <input
                    type="file"
                    name="product_pdf"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfChange}
                    className="w-full rounded-lg border p-3"
                />

                {pdfName && (
                    <p className="mt-2 text-sm text-green-700">
                        Selected: {pdfName}
                    </p>
                )}

                {pdfError && (
                    <p className="mt-2 text-sm text-red-600">
                        {pdfError}
                    </p>
                )}
            </section>

            <hr />

            {/* Gallery */}
            <section>
                <h2 className="mb-2 text-lg font-semibold">
                    Product Gallery
                </h2>

                <p className="mb-3 text-sm text-gray-500">
                    Upload multiple preview images. Maximum 5 MB each.
                </p>

                <input
                    id="gallery_images"
                    type="file"
                    name="gallery_images"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    onChange={handleGalleryChange}
                    className="w-full rounded-lg border p-3"
                />

                {galleryError && (
                    <p className="mt-2 text-sm text-red-600">
                        {galleryError}
                    </p>
                )}

                {galleryPreviews.length > 0 && (
                    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                        {galleryPreviews.map((preview, index) => (
                            <div key={preview} className="relative">
                                <img
                                    src={preview}
                                    alt={`Gallery preview ${index + 1}`}
                                    className="h-36 w-full rounded-lg border object-cover"
                                />

                                <button
                                    type="button"
                                    onClick={() => removeGalleryImage(index)}
                                    className="mt-2 text-sm text-red-600 hover:underline"
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <hr />

            {/* Features */}
            <section>
                <h2 className="mb-2 text-lg font-semibold">
                    Product Features
                </h2>

                <p className="mb-4 text-sm text-gray-500">
                    Add the key features of your digital product.
                </p>

                <div className="space-y-3">
                    {features.map((feature, index) => (
                        <div key={index} className="flex gap-2">
                            <input
                                type="text"
                                name="feature"
                                value={feature}
                                onChange={(e) =>
                                    updateFeature(index, e.target.value)
                                }
                                placeholder={`Feature ${index + 1}`}
                                className="w-full rounded-lg border p-3"
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setFeatures((current) =>
                                        current.filter((_, i) => i !== index)
                                    )
                                }
                                className="rounded-lg border px-4 text-red-600 hover:bg-red-50"
                            >
                                Remove
                            </button>
                        </div>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() =>
                        setFeatures((current) => [...current, ""])
                    }
                    className="mt-3 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
                >
                    + Add Feature
                </button>
            </section>

            <hr />

            {/* FAQs */}
            <section>
                <h2 className="mb-2 text-lg font-semibold">
                    Frequently Asked Questions
                </h2>

                <p className="mb-4 text-sm text-gray-500">
                    Add questions and their answers.
                </p>

                <div className="space-y-5">
                    {faqs.map((faq, index) => (
                        <div
                            key={index}
                            className="space-y-3 rounded-lg border p-4"
                        >
                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Question {index + 1}
                                </label>

                                <input
                                    type="text"
                                    name="faq_question"
                                    value={faq.question}
                                    onChange={(e) =>
                                        updateFaq(index, "question", e.target.value)
                                    }
                                    placeholder="Enter question"
                                    className="w-full rounded-lg border p-3"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Answer
                                </label>

                                <textarea
                                    name="faq_answer"
                                    value={faq.answer}
                                    onChange={(e) =>
                                        updateFaq(index, "answer", e.target.value)
                                    }
                                    placeholder="Enter answer"
                                    rows={3}
                                    className="w-full rounded-lg border p-3"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setFaqs((current) =>
                                        current.filter((_, i) => i !== index)
                                    )
                                }
                                className="text-sm text-red-600 hover:underline"
                            >
                                Remove FAQ
                            </button>
                        </div>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() =>
                        setFaqs((current) => [
                            ...current,
                            { question: "", answer: "" },
                        ])
                    }
                    className="mt-3 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
                >
                    + Add FAQ
                </button>
            </section>
        </div>
    );
}
