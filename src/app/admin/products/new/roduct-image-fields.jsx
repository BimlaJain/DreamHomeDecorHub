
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
                accept="image/*"
                onChange={handleChange}
                className="w-full rounded-lg border p-3"
            />

            {error && (
                <p className="mt-2 text-sm text-red-600">
                    {error}
                </p>
            )}

            {preview && (
                <div className="mt-4">
                    <img
                        src={preview}
                        alt={`${label} preview`}
                        className="h-48 w-full rounded-lg border object-contain bg-gray-50"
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
    return (
        <div className="space-y-6 rounded-xl border border-gray-200 p-5">
            <div>
                <h2 className="text-lg font-semibold">
                    Product Images
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                    Upload product thumbnail and cover image.
                    Maximum size: 5 MB each.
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
        </div>
    );
}
