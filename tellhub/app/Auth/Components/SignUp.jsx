"use client";
import React, { useState } from "react";
import { signUpAndSendOtp } from "../actions/authActions";
import { showAlert } from "@/lib/alert";

export default function SignUp({ setShow, onGoogleSignIn, setUserEmail }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!name.trim() || !email.trim() || !password.trim()) {
            showAlert("Please fill all fields!");
            return;
        }

        setLoading(true);
        const good = await signUpAndSendOtp({ name, email, password });
        setLoading(false);

        if (good.success) {
            showAlert(good.message);
            setUserEmail(email);
            setShow("Otp");
        } else {
            showAlert(good.error);
        }
    };

    return (
        <div className="auth-card">
            {/* Top Pill Switcher */}
            <div className="tab-switcher">
                <button
                    type="button"
                    className="tab-btn"
                    onClick={() => setShow("SignInfrom")}
                >
                    Login
                </button>
                <button type="button" className="tab-btn active">
                    Sign Up
                </button>
            </div>

            <div className="card-header">
                <h1>Create Account</h1>
                <p className="subtitle">Join TellHub and start chatting instantly</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
                <div className="input-group">
                    <label>Full Name</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your name"
                        required
                    />
                </div>

                <div className="input-group">
                    <label>Email Address</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                    />
                </div>

                <div className="input-group">
                    <label>Password</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                    />
                </div>

                <button type="submit" className="primary-btn" disabled={loading}>
                    {loading ? "Sending OTP..." : "Create Account"}
                </button>
            </form>

            <div className="divider">
                <span>OR CONTINUE WITH</span>
            </div>

            {/* Google Sign Up Button */}
            <form action={onGoogleSignIn}>
                <button type="submit" className="google-btn">
                    <svg width="20" height="20" viewBox="0 0 24 24">
                        <path
                            fill="#4285F4"
                            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                            fill="#FBBC05"
                            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                    </svg>
                    <span>Google</span>
                </button>
            </form>
        </div>
    );
}
