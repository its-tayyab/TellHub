"use server";

import { getDb } from "@/lib/mongodb";
import { sendOtpToEmail } from "@/lib/otp";
import { Check } from "../../Auth/actions/CheckUser";

async function getSecurityOtpsCollection() {
    const db = await getDb();
    const otps = db.collection("Security_OTPs");
    await otps.createIndex({ createdAt: 1 }, { expireAfterSeconds: 300 });
    return otps;
}

export async function updateUsername({ email, key, newUsername }) {
    try {
        const auth = await Check({ email, key });
        if (!auth.success) return { success: false, error: "Unauthorized session" };

        const trimmed = newUsername?.trim();
        if (!trimmed || trimmed.length < 3) {
            return { success: false, error: "Username must be at least 3 characters" };
        }

        const validEmail = email.toLowerCase().trim();
        const db = await getDb();
        const users = db.collection("Users");

        const existing = await users.findOne({
            username: trimmed,
            email: { $ne: validEmail },
        });
        if (existing) {
            return { success: false, error: "Username already taken" };
        }

        const result = await users.updateOne(
            { email: validEmail },
            { $set: { username: trimmed, name: trimmed } }
        );

        if (result.matchedCount === 0) {
            return { success: false, error: "User not found" };
        }

        return { success: true, username: trimmed };
    } catch (err) {
        console.error("updateUsername error:", err);
        return { success: false, error: "Failed to update username" };
    }
}

export async function sendSecurityOTP({ currentEmail, key, targetEmail, purpose }) {
    try {
        const auth = await Check({ email: currentEmail, key });
        if (!auth.success) return { success: false, error: "Unauthorized session" };

        const validCurrentEmail = currentEmail.toLowerCase().trim();
        const recipient =
            purpose === "change_email"
                ? targetEmail?.trim().toLowerCase()
                : validCurrentEmail;

        if (!recipient || !recipient.includes("@")) {
            return { success: false, error: "Please enter a valid email address" };
        }

        const db = await getDb();
        const users = db.collection("Users");

        if (purpose === "change_email") {
            if (recipient === validCurrentEmail) {
                return { success: false, error: "New email must be different from current email" };
            }
            const exists = await users.findOne({ email: recipient });
            if (exists) {
                return { success: false, error: "Email is already registered" };
            }
        }

        const otpRes = await sendOtpToEmail(recipient);
        if (!otpRes?.success || !otpRes?.otp) {
            return { success: false, error: "Failed to send OTP email." };
        }

        const cleanOtp = String(otpRes.otp).trim();

        if (purpose === "change_email" && process.env.NODE_ENV !== "production") {
            console.log("CHANGE_EMAIL OTP:", recipient, cleanOtp);
        }

        const otps = await getSecurityOtpsCollection();
        await otps.deleteMany({ ownerEmail: validCurrentEmail, purpose });
        await otps.insertOne({
            ownerEmail: validCurrentEmail,
            targetEmail: recipient,
            purpose,
            otp: cleanOtp,
            createdAt: new Date(),
        });

        return { success: true, message: `OTP sent to ${recipient}` };
    } catch (err) {
        console.error("sendSecurityOTP error:", err);
        return { success: false, error: "Failed to send OTP" };
    }
}

export async function verifyAndChangeEmail({ currentEmail, key, newEmail, otp }) {
    try {
        const auth = await Check({ email: currentEmail, key });
        if (!auth.success) return { success: false, error: "Unauthorized session" };

        const validCurrentEmail = currentEmail.toLowerCase().trim();
        const formattedNewEmail = newEmail?.trim().toLowerCase();
        const cleanOtp = String(otp || "").trim();

        const otps = await getSecurityOtpsCollection();
        const record = await otps.findOne({
            ownerEmail: validCurrentEmail,
            purpose: "change_email",
            targetEmail: formattedNewEmail,
            otp: cleanOtp,
        });

        if (!record) {
            return { success: false, error: "Invalid or expired OTP code" };
        }

        const db = await getDb();
        const users = db.collection("Users");

        const alreadyTaken = await users.findOne({ email: formattedNewEmail });
        if (alreadyTaken && alreadyTaken.email !== validCurrentEmail) {
            return { success: false, error: "Email is already registered" };
        }

        const result = await users.updateOne(
            { email: validCurrentEmail },
            { $set: { email: formattedNewEmail } }
        );

        if (result.matchedCount === 0) {
            return { success: false, error: "User not found" };
        }

        await otps.deleteMany({ ownerEmail: validCurrentEmail, purpose: "change_email" });
        return { success: true, newEmail: formattedNewEmail };
    } catch (err) {
        console.error("verifyAndChangeEmail error:", err);
        return { success: false, error: "Failed to update email" };
    }
}

export async function verifyAndDeleteAccount({ email, key, otp }) {
    try {
        const auth = await Check({ email, key });
        if (!auth.success) return { success: false, error: "Unauthorized session" };

        const validEmail = email.toLowerCase().trim();
        const cleanOtp = String(otp || "").trim();

        const otps = await getSecurityOtpsCollection();
        const record = await otps.findOne({
            ownerEmail: validEmail,
            purpose: "delete_account",
            otp: cleanOtp,
        });

        if (!record) {
            return { success: false, error: "Invalid or expired OTP code" };
        }

        const db = await getDb();
        const users = db.collection("Users");
        await users.deleteOne({ email: validEmail });

        await otps.deleteMany({ ownerEmail: validEmail });
        return { success: true };
    } catch (err) {
        console.error("verifyAndDeleteAccount error:", err);
        return { success: false, error: "Failed to delete account" };
    }
}
