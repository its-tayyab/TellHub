"use client";
import React, { useState, useRef } from "react";
import { loginAndSendOtp, VerifyLogin } from "../actions/authlogin";
import { showAlert } from "@/lib/alert";

export default function SignInfrom({ setShow, onGoogleSignIn }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [step, setStep] = useState("login");
    const [loading, setLoading] = useState(false);
    const inputRefs = useRef([]);

    // 6-Digit OTP Handlers
    const handleOtpChange = (index, value) => {
        if (!/^\d*$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value.slice(-1);
        setOtp(newOtp);

        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (e) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData("text").trim().slice(0, 6);
        if (!/^\d+$/.test(pasted)) return;

        const digits = pasted.split("");
        const newOtp = [...otp];
        digits.forEach((digit, idx) => {
            if (idx < 6) newOtp[idx] = digit;
        });
        setOtp(newOtp);
        inputRefs.current[Math.min(digits.length, 5)]?.focus();
    };

    // Step 1: Email & Password Submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        const cleanEmail = email.toLowerCase().trim();
        const cleanPassword = password.trim();

        if (!cleanEmail || !cleanPassword) {
            showAlert("Please enter both email and password.");
            return;
        }

        setLoading(true);
        try {
            const res = await loginAndSendOtp({ email: cleanEmail, password: cleanPassword });

            if (res.success) {
                showAlert(res.message);
                setStep("otp");
            } else {
                showAlert(res.error);
            }
        } catch (err) {
            showAlert("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify Login OTP
    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        const cleanOtp = otp.join("");

        if (cleanOtp.length < 6) {
            showAlert("Please enter the complete 6-digit OTP.");
            return;
        }

        setLoading(true);
        try {
            const res = await VerifyLogin({ email: email.toLowerCase().trim(), otp: cleanOtp });

            if (res.success) {
                showAlert(res.message);

                localStorage.setItem("tellhub_key", res.user.key);
                localStorage.setItem("tellhub_email", res.user.email);
                localStorage.setItem("tellhub_name", res.user.username);

                window.location.href = "/";
            } else {
                showAlert(res.error);
            }
        } catch (err) {
            showAlert("OTP verification failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-card">
            <div className="tab-switcher">
                <button type="button" className="tab-btn active">
                    Login
                </button>
                <button
                    type="button"
                    className="tab-btn"
                    onClick={() => setShow("SignUp")}
                >
                    Sign Up
                </button>
            </div>

            {step === "login" ? (
                <>
                    <div className="card-header">
                        <h1>Welcome Back</h1>
                        <p className="subtitle">Enter your credentials to access your account</p>
                    </div>

                    <form className="auth-form" onSubmit={handleSubmit}>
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
                            <div className="label-row">
                                <label>Password</label>
                                <button
                                    type="button"
                                    onClick={() => setShow("Forget")}
                                    className="forgot-link-modern"
                                >
                                    Forgot Password?
                                </button>
                            </div>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <button type="submit" className="primary-btn" disabled={loading}>
                            {loading ? "Checking..." : "Sign In"}
                        </button>
                    </form>

                    <div className="divider">
                        <span>OR CONTINUE WITH</span>
                    </div>

                    <button
                        type="button"
                        className="google-btn"
                        onClick={onGoogleSignIn}
                        disabled={loading}
                    >
                        <GoogleIcon />
                        <span>Google</span>
                    </button>
                </>
            ) : (
                <div className="otp-section">
                    <div className="card-header">
                        <div className="otp-badge">Two-Step Verification</div>
                        <h1>Verify Login OTP</h1>
                        <p className="subtitle">
                            Enter the 6-digit code sent to <strong>{email}</strong>
                        </p>
                    </div>

                    <form className="auth-form" onSubmit={handleVerifyOtp}>
                        <div className="otp-boxes" onPaste={handleOtpPaste}>
                            {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={(el) => (inputRefs.current[index] = el)}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={1}
                                    placeholder=" "
                                    value={digit}
                                    onChange={(e) => handleOtpChange(index, e.target.value)}
                                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                    className="otp-digit-input"
                                    autoFocus={index === 0}
                                />
                            ))}
                        </div>

                        <button type="submit" className="primary-btn" disabled={loading}>
                            {loading ? "Verifying..." : "Verify & Login"}
                        </button>
                    </form>

                    <div className="otp-footer">
                        <button
                            type="button"
                            className="back-link-btn"
                            onClick={() => {
                                setStep("login");
                                setOtp(["", "", "", "", "", ""]);
                            }}
                        >
                            ← Back to Login
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

function GoogleIcon() {
    return (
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
    );
}
