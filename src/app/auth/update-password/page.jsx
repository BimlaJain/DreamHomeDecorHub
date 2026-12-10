
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

export default function UpdatePassword() {
    const router = useRouter();

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [sessionValid, setSessionValid] = useState(false);

    useEffect(() => {
        let active = true;

        const checkSession = async () => {
            const { data, error } = await supabase.auth.getUser();

            if (!active) return;

            if (error || !data.user) {
                setError(
                    "Your recovery session is invalid or expired. Please request a new password reset link."
                );
                setSessionValid(false);
            } else {
                setSessionValid(true);
            }

            setCheckingSession(false);
        };

        checkSession();

        return () => {
            active = false;
        };
    }, []);

    const handleUpdatePassword = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        if (!sessionValid) {
            setError("Please use a valid password recovery link.");
            return;
        }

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

            setMessage(
                "Password updated successfully! Redirecting to login..."
            );

            setPassword("");
            setConfirmPassword("");

            await supabase.auth.signOut();

            router.replace("/admin/login");

        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    if (checkingSession) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-[#FAF6F1]">
                <p className="text-[#8C603A]">
                    Verifying recovery session...
                </p>
            </main>
        );
    }

    return (
        <main className="min-h-screen flex items-center justify-center bg-[#FAF6F1] px-5">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

                <h1 className="text-3xl font-semibold text-[#8C603A]">
                    Reset Password
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                    Create a new password for your account.
                </p>

                {sessionValid ? (
                    <form
                        onSubmit={handleUpdatePassword}
                        className="mt-8 space-y-5"
                    >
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
                            onChange={(e) =>
                                setConfirmPassword(e.target.value)
                            }
                            required
                            minLength={8}
                            autoComplete="new-password"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#8C603A]"
                        />

                        {error && (
                            <p className="text-sm text-red-600">
                                {error}
                            </p>
                        )}

                        {message && (
                            <p className="text-sm text-green-600">
                                {message}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-[#8C603A] py-3 font-medium text-white hover:bg-[#704A2D] disabled:opacity-60"
                        >
                            {loading
                                ? "Updating..."
                                : "Update Password"}
                        </button>
                    </form>
                ) : (
                    <div className="mt-6 space-y-4">
                        <p className="text-sm text-red-600">
                            {error}
                        </p>

                        <button
                            onClick={() => router.replace("/admin/login")}
                            className="text-sm text-[#8C603A] hover:underline"
                        >
                            Back to Login
                        </button>
                    </div>
                )}
            </div>
        </main>
    );
}
