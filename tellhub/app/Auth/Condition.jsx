"use client";
import React, { useState, useEffect } from "react";
import SignInfrom from "./Components/SignInform";
import SignUp from "./Components/SignUp";
import Forget from "./Components/Forget";
import Otp from "./Components/Otp"; // 1. Otp component import karein

export default function Condition({ onGoogleSignIn }) {
    const [show, setShow] = useState("SignInfrom");
    const [userEmail, setUserEmail] = useState(""); // 2. Email save karne ke liye state
    useEffect(() => {
        const titles = {
            SignInfrom: "Login | TellHub",
            SignUp: "Create Account | TellHub",
            Otp: "Verify OTP | TellHub",
            Forget: "Reset Password | TellHub",
        };
        document.title = titles[show] || "TellHub";
    }, [show]);

    return (
        <>
            {show === "SignInfrom" && (
                <SignInfrom setShow={setShow} onGoogleSignIn={onGoogleSignIn} />
            )}
            {show === "SignUp" && (
                <SignUp
                    setShow={setShow}
                    onGoogleSignIn={onGoogleSignIn}
                    setUserEmail={setUserEmail} // 3. SignUp ko pass karein
                />
            )}
            {show === "Otp" && (
                <Otp email={userEmail} setShow={setShow} /> // 4. Otp ko email pass karein
            )}
            {show === "Forget" && <Forget setShow={setShow} />}
        </>
    );
}
