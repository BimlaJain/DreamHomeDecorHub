
"use client";

import { useState } from "react";

export default function PurchaseCheckout({ product }) {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);

    const handleCheckout = async () => {
        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            alert("Please enter a valid email address.");
            return;
        }

        try {
            setLoading(true);

            // Load Razorpay Checkout script
            if (!window.Razorpay) {
                const script = document.createElement("script");
                script.src = "https://checkout.razorpay.com/v1/checkout.js";
                script.async = true;

                document.body.appendChild(script);

                await new Promise((resolve, reject) => {
                    script.onload = resolve;
                    script.onerror = reject;
                });
            }

            // Create Razorpay order
            const orderResponse = await fetch("/api/create-order", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    productId: product.id,
                    email,
                }),
            });

            const orderData = await orderResponse.json();

            if (!orderResponse.ok) {
                throw new Error(orderData.error || "Unable to create order.");
            }

            const options = {
                key: orderData.keyId,
                amount: orderData.amount,
                currency: orderData.currency,
                name: "Styled by Vimal",
                description: orderData.productName,
                order_id: orderData.orderId,

                prefill: {
                    email,
                },

                theme: {
                    color: "#29251F",
                },

                handler: async function (paymentResponse) {
                    try {
                        const verifyResponse = await fetch(
                            "/api/verify-payment",
                            {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json",
                                },
                                body: JSON.stringify({
                                    ...paymentResponse,
                                    productId: product.id,
                                    email,
                                }),
                            }
                        );

                        const result = await verifyResponse.json();

                        if (!verifyResponse.ok || !result.success) {
                            throw new Error(
                                result.error || "Payment verification failed."
                            );
                        }

                        if (result.downloadUrl) {
                            window.location.assign(result.downloadUrl);
                        } else {
                            alert(
                                "Payment verified! Please check your email for your download link."
                            );
                        }

                    } catch (error) {
                        console.error("Payment verification:", error);

                        alert(
                            "We received your payment response, but verification is pending. Please contact support before trying to pay again."
                        );

                        setLoading(false);
                    }
                },

                modal: {
                    ondismiss: () => {
                        setLoading(false);
                    },
                },
            };

            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", function (response) {
                console.error("Payment failed:", response.error);
                alert("Payment was unsuccessful. Please try again.");
                setLoading(false);
            });

            razorpay.open();

        } catch (error) {
            console.error("Checkout error:", error);
            alert(error.message || "Something went wrong.");
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto">
            <label
                htmlFor="checkout-email"
                className="block text-xs uppercase tracking-widest mb-3"
            >
                Enter your email address
            </label>

            <input
                id="checkout-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full bg-white border border-[#D8D0C4] px-5 py-4 text-sm outline-none focus:border-[#29251F]"
            />

            <button
                type="button"
                onClick={handleCheckout}
                disabled={loading}
                className="w-full mt-4 bg-[#29251F] text-white px-8 py-5 text-xs uppercase tracking-[0.2em] transition hover:bg-[#494239] disabled:opacity-60 disabled:cursor-not-allowed"
            >
                {loading ? "Processing..." : "Continue to Secure Checkout"}
            </button>

            <p className="mt-4 text-xs text-[#81776D]">
                Your download link will be available after payment verification.
            </p>
        </div>
    );
}
