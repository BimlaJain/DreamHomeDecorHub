
"use client"

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import Link from "next/link";

export default function AdminLogin() {
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    const handleLogin = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password,
                });

            if (error) {
                setError(error.message);
                return;
            }

            if (data.session) {
                setSuccess("Login successful! Redirecting...");

                router.replace("/admin");
                router.refresh();
            } else {
                setError("Login failed. Please try again.");
            }

        } catch (err) {
            console.error("Login error:", err);
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };


    const handleForgotPassword = async () => {
        setError("");
        setSuccess("");

        if (!email.trim()) {
            setError("Please enter your email first.");
            return;
        }

        setLoading(true);

        try {
            const callbackUrl = new URL(
                "/auth/callback",
                window.location.origin
            );

            callbackUrl.searchParams.set(
                "next",
                "/auth/update-password"
            );
            console.log(
                "PASSWORD RESET REDIRECT:",
                callbackUrl.toString()
            );

            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
            });

            if (error) {
                setError(error.message);
            } else {
                setSuccess(
                    "Password recovery email sent! Check your inbox."
                );
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };



    return (
        <main className="min-h-screen flex flex-col items-center justify-center bg-[#FAF6F1] px-5">
            <Link
                href="/"
                className="group flex flex-col items-center mb-10 "
            >

                <div className="flex items-baseline gap-1">
                    <span className="font-serif text-[21px] italic tracking-tight text-[#292725]">
                        Styled
                    </span>
                    <span className="font-serif text-[13px] italic text-[#a58b72]">
                        by
                    </span>
                </div>

                <h1 className="font-serif text-[35px] font-semibold uppercase leading-[0.85] tracking-[0.12em] text-[#292725] transition-all duration-300 group-hover:tracking-[0.18em]">
                    Vimal
                </h1>

            </Link>
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

                <h1 className="text-3xl font-semibold text-[#8C603A]">
                    Admin Login
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                    Welcome back to Styled by Vimal.
                </p>

                <form onSubmit={handleLogin} className="mt-8 space-y-5">

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Email Address
                        </label>

                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            required
                            autoComplete="username"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#8C603A]"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Password
                        </label>

                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            required
                            autoComplete="current-password"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#8C603A]"
                        />
                    </div>

                    {error && (
                        <p className="text-sm text-red-600">
                            {error}
                        </p>
                    )}
                    {success && (
                        <p className="text-sm text-green-600">
                            {success}
                        </p>
                    )}


                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-[#8C603A] py-3 font-medium text-white transition hover:bg-[#704A2D] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? "Signing in..." : "Sign In"}
                    </button>

                    <button
                        type="button"
                        onClick={handleForgotPassword}
                        disabled={loading}
                        className="w-full text-sm text-[#8C603A] hover:underline"
                    >
                        Forgot Password?
                    </button>


                </form>
            </div>
        </main>
    );
}

