"use client";
import React, { useState } from "react";
import { forgetPassword, resetPasswordWithOtp } from "../actions/authforget";
import { showAlert } from "@/lib/alert";

export default function Forget({ setShow }) {
    // Steps: 1 = Email, 2 = OTP Verify, 3 = New Password
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Step 1: Email par OTP bhejna
    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim()) {
            setError("Please enter your email address");
            return;
        }

        setLoading(true);
        const res = await forgetPassword({ email });
        setLoading(false);

        if (res.success) {
            showAlert(res.message);
            setStep(2);
        } else {
            setError(res.error);
            showAlert(res.error);
        }
    };

    // Step 2: 6-digit OTP check kar ke Step 3 par jana
    const handleVerifyOtp = (e) => {
        e.preventDefault();
        setError("");

        if (otp.trim().length < 6) {
            setError("Please enter the complete 6-digit OTP code");
            return;
        }

        setStep(3);
    };

    // Step 3: OTP + Naya Password server par bhej kar update karna
    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError("");

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match!");
            return;
        }

        setLoading(true);
        const res = await resetPasswordWithOtp({
            email,
            otp,
            NewPassword: newPassword,
        });
        setLoading(false);

        if (res.success) {
            showAlert(res.message);
            setShow("SignInfrom"); // Password change hone ke baad wapas Login par
        } else {
            setError(res.error);
            showAlert(res.error);
            // Agar OTP ghalat ya expire ho to wapas Step 2 par bhej dein
            if (res.error.toLowerCase().includes("otp")) {
                setStep(2);
            }
        }
    };

    return (
        <div className="auth-card">
            <div className="card-header">
                <h1>
                    {step === 1 && "Forgot Password"}
                    {step === 2 && "Verify OTP"}
                    {step === 3 && "New Password"}
                </h1>
                <p className="subtitle">
                    {step === 1 && "Enter your email to receive a 6-digit OTP"}
                    {step === 2 && `We sent a verification code to ${email}`}
                    {step === 3 && "Create a strong new password for your account"}
                </p>
            </div>

            {/* Error Message Box */}
            {error && (
                <div
                    style={{
                        padding: "10px 14px",
                        borderRadius: "10px",
                        background: "#fee2e2",
                        color: "#991b1b",
                        fontSize: "13px",
                        marginBottom: "14px",
                        textAlign: "center",
                    }}
                >
                    {error}
                </div>
            )}

            {/* STEP 1: Email Input */}
            {step === 1 && (
                <form className="auth-form" onSubmit={handleSendOtp}>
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

                    <button type="submit" className="primary-btn" disabled={loading}>
                        {loading ? "Sending OTP..." : "Send OTP"}
                    </button>
                </form>
            )}

            {/* STEP 2: OTP Input */}
            {step === 2 && (
                <form className="auth-form" onSubmit={handleVerifyOtp}>
                    <div className="input-group">
                        <label>Enter 6-Digit OTP</label>
                        <input
                            type="text"
                            maxLength={6}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                            placeholder="123456"
                            style={{
                                textAlign: "center",
                                letterSpacing: "6px",
                                fontSize: "18px",
                                fontWeight: "700",
                            }}
                            required
                        />
                    </div>

                    <div className="forgot-row">
                        <button
                            type="button"
                            onClick={handleSendOtp}
                            disabled={loading}
                            className="forgot-link"
                            style={{ background: "none", border: "none", cursor: "pointer" }}
                        >
                            {loading ? "Resending..." : "Resend OTP"}
                        </button>
                    </div>

                    <button type="submit" className="primary-btn">
                        Continue
                    </button>
                </form>
            )}

            {/* STEP 3: New Password Input */}
            {step === 3 && (
                <form className="auth-form" onSubmit={handleResetPassword}>
                    <div className="input-group">
                        <label>New Password</label>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="••••••••"
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label>Confirm Password</label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="••••••••"
                            required
                        />
                    </div>

                    <button type="submit" className="primary-btn" disabled={loading}>
                        {loading ? "Updating Password..." : "Update Password"}
                    </button>
                </form>
            )}

            <div className="divider">
                <span>OR</span>
            </div>

            <button
                type="button"
                className="google-btn"
                onClick={() => setShow("SignInfrom")}
            >
                ← Back to Login
            </button>
        </div>
    );
}
