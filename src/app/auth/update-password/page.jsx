
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

export default function UpdatePassword() {
    const router = useRouter();

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleUpdatePassword = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        if (password.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            const { error } = await supabase.auth.updateUser({
                password,
            });

            if (error) {
                setError(error.message);
                return;
            }

            setMessage("Password updated successfully!");

            setTimeout(() => {
                router.push("/admin/login");
            }, 2000);

        } catch (err) {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-[#FAF6F1] px-5">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

                <h1 className="text-3xl font-semibold text-[#8C603A]">
                    Reset Password
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                    Create a new password for your account.
                </p>

                <form onSubmit={handleUpdatePassword} className="mt-8 space-y-5">

                    <input
                        type="password"
                        placeholder="New password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#8C603A]"
                    />

                    <input
                        type="password"
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#8C603A]"
                    />

                    {error && (
                        <p className="text-sm text-red-600">{error}</p>
                    )}

                    {message && (
                        <p className="text-sm text-green-600">{message}</p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-[#8C603A] py-3 font-medium text-white hover:bg-[#704A2D] disabled:opacity-60"
                    >
                        {loading ? "Updating..." : "Update Password"}
                    </button>

                </form>
            </div>
        </main>
    );
}
