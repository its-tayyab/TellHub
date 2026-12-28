"use client";
import React, { useState, useRef } from "react";
import { VerifyOtp } from "../actions/authActions";
import { showAlert } from "@/lib/alert";

export default function Otp({ email, setShow }) {
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [loading, setLoading] = useState(false);
    const inputRefs = useRef([]);

    // Digit type karne par agle box par focus jaye
    const handleChange = (index, value) => {
        if (!/^\d*$/.test(value)) return; // Sirf numbers allow karein

        const newOtp = [...otp];
        newOtp[index] = value.slice(-1);
        setOtp(newOtp);

        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    // Backspace dabane par pichle box par wapas jaye
    const handleKeyDown = (index, e) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    // Poora 6-digit OTP paste karne par sab boxes bhar jayein
    const handlePaste = (e) => {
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

    // OTP Verify Submit
    const handleVerify = async (e) => {
        e.preventDefault();
        const fullOtp = otp.join("");

        if (fullOtp.length < 6) {
            showAlert("Please enter the complete 6-digit OTP.");
            return;
        }

        setLoading(true);
        const res = await VerifyOtp({ email, otp: fullOtp });
        setLoading(false);

        if (res.success) {
            showAlert(res.message);

            localStorage.setItem("tellhub_key", res.user.key);
            localStorage.setItem("tellhub_name", res.user.name);
            localStorage.setItem("tellhub_email", res.user.email);
            window.location.href = "/";
        } else {
            showAlert(res.error);
        }
    };

    return (
        <div className="auth-card otp-section">
            <div className="card-header">
                <div className="otp-badge">✉️ Email Verification</div>
                <h1>Verify Your Email</h1>
                <p className="subtitle">
                    We sent a 6-digit code to <strong>{email}</strong>
                </p>
            </div>

            <form className="auth-form" onSubmit={handleVerify}>
                <div className="otp-boxes" onPaste={handlePaste}>
                    {otp.map((digit, index) => (
                        <input
                            key={index}
                            ref={(el) => (inputRefs.current[index] = el)}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            placeholder=" "
                            value={digit}
                            onChange={(e) => handleChange(index, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(index, e)}
                            className="otp-digit-input"
                            autoFocus={index === 0}
                        />
                    ))}
                </div>

                <button type="submit" className="primary-btn" disabled={loading}>
                    {loading ? "Verifying..." : "Verify OTP"}
                </button>
            </form>

            <div className="otp-footer">
                <button
                    type="button"
                    className="back-link-btn"
                    onClick={() => setShow("SignUp")}
                >
                    ← Back to Sign Up
                </button>
            </div>
        </div>
    );
}
