"use server";

import { getDb } from "@/lib/mongodb";
import bcrypt from "bcryptjs";
import { sendOtpToEmail } from "@/lib/otp";
import { createSessionKey } from "@/lib/keyMaker";

export async function loginAndSendOtp({ email, password }) {
    try {
        if (!email || !password) {
            return { success: false, error: "All fields are required" };
        }

        const validEmail = email.toLowerCase().trim();
        const db = await getDb();
        const Users = db.collection("Users");
        const UnverifedLogin = db.collection("UnverifedLogin");

        // 1. User aur Password check karein
        const Valid = await Users.findOne({ email: validEmail });
        if (!Valid || !Valid.password) {
            return { success: false, error: "Invalid Password or Email" };
        }

        const isPasswordValid = await bcrypt.compare(password, Valid.password);
        if (!isPasswordValid) {
            return { success: false, error: "Invalid Password or Email" };
        }

        // 2. OTP email par bhejein
        const otpRes = await sendOtpToEmail(validEmail);
        if (!otpRes?.success || !otpRes?.otp) {
            console.error("Brevo/OTP Send Failed:", otpRes);
            return { success: false, error: "Failed to send OTP email. Try again." };
        }
            console.log(otpRes)
        // 3. Purana stuck OTP delete karke naya save karein (taake 5 min lock na lage)
        await UnverifedLogin.deleteMany({ email: validEmail });
        await UnverifedLogin.createIndex({ createdAt: 1 }, { expireAfterSeconds: 300 });
        await UnverifedLogin.insertOne({
            email: validEmail,
            otp: String(otpRes.otp).trim(),
            createdAt: new Date(),
        });

        return { success: true, message: "OTP sent to your email. Verify please!" };
    } catch (error) {
        console.error("Login OTP Error:", error);
        return { success: false, error: "Error in LogIn, please try again later." };
    }
}

export async function VerifyLogin({ email, otp }) {
    try {
        if (!email || !otp) {
            return { success: false, error: "All fields are required" };
        }

        const validEmail = email.toLowerCase().trim();
        const cleanOtp = String(otp).trim();
        const db = await getDb();
        const Users = db.collection("Users");
        const UnverifedLogin = db.collection("UnverifedLogin");

        const ValidOtp = await UnverifedLogin.findOne({
            email: validEmail,
            otp: cleanOtp,
        });

        if (!ValidOtp) {
            return { success: false, error: "Invalid or expired OTP." };
        }

        const user = await Users.findOne({ email: validEmail });
        if (!user) {
            return { success: false, error: "No Account Found with this Email" };
        }

        // Safe session key extraction (chahe object return ho ya string)
        const sessionRes = createSessionKey();
        const finalKey =
            typeof sessionRes === "string"
                ? sessionRes
                : sessionRes?.pinkey || sessionRes?.key || String(Date.now());

        await Users.updateOne(
            { email: validEmail },
            { $set: { key: finalKey } }
        );

        await UnverifedLogin.deleteMany({ email: validEmail });

        return {
            success: true,
            message: "Login successful!",
            user: {
                id: user._id.toString(),
                username: user.username,
                email: user.email,
                key: finalKey,
            },
        };
    } catch (error) {
        console.error("Verify Login Error:", error);
        return { success: false, error: "Error in LogIn, please try again later." };
    }
}
