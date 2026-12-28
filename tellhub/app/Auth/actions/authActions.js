
"use server";

import { getDb } from "@/lib/mongodb";
import bcrypt from "bcryptjs";
import { sendOtpToEmail } from "@/lib/otp";
import { createSessionKey } from "@/lib/keyMaker";
import { randomInt, createHash } from "crypto";

const OTP_EXPIRY = 5 * 60 * 1000;

function hashOtp(otp) {
    return createHash("sha256").update(String(otp)).digest("hex");
}

export async function signUpAndSendOtp({ name, email, password }) {
    try {
        if (!name?.trim() || !email?.trim() || !password) {
            return {
                success: false,
                error: "All fields are required."
            };
        }

        const validEmail = email.toLowerCase().trim();

        if (password.length < 8) {
            return {
                success: false,
                error: "Password must be at least 8 characters."
            };
        }

        const db = await getDb();

        const Users = db.collection("Users");
        const UnverifiedUsers = db.collection("Unverifed_Users");

        const existingUser = await Users.findOne({
            email: validEmail
        });

        if (existingUser) {
            return {
                success: false,
                error: "This email is already registered."
            };
        }

        const otp = randomInt(100000, 1000000).toString();

        const otpResult = await sendOtpToEmail(validEmail, otp);
        console.log(otpResult)

        if (!otpResult.success) {
            return {
                success: false,
                error: "Failed to send OTP email."
            };
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await UnverifiedUsers.updateOne(
            { email: validEmail },
            {
                $set: {
                    email: validEmail,
                    name: name.trim(),
                    password: hashedPassword,
                    otpHash: hashOtp(otp),
                    createdAt: new Date()
                }
            },
            { upsert: true }
        );

        return {
            success: true,
            message: "OTP sent to your email. Verify to continue."
        };

    } catch (error) {
        console.error("SignUp OTP Error:", error);

        return {
            success: false,
            error: "Signup failed. Please try again."
        };
    }
}

export async function VerifyOtp({ email, otp }) {
    try {
        if (!email?.trim() || !otp?.trim()) {
            return {
                success: false,
                error: "Email and OTP are required."
            };
        }

        const validEmail = email.toLowerCase().trim();
        const validOtp = otp.trim();

        if (!/^\d{6}$/.test(validOtp)) {
            return {
                success: false,
                error: "Please enter a valid 6-digit OTP."
            };
        }

        const db = await getDb();

        const Users = db.collection("Users");
        const UnverifiedUsers = db.collection("Unverifed_Users");

        const existingUser = await Users.findOne({
            email: validEmail
        });

        if (existingUser) {
            return {
                success: false,
                error: "Email already registered."
            };
        }

        const pendingUser = await UnverifiedUsers.findOne({
            email: validEmail
        });

        if (!pendingUser) {
            return {
                success: false,
                error: "OTP not found. Please signup again."
            };
        }

        const expiryTime =
            new Date(pendingUser.createdAt).getTime() + OTP_EXPIRY;

        if (Date.now() > expiryTime) {
            await UnverifiedUsers.deleteOne({
                _id: pendingUser._id
            });

            return {
                success: false,
                error: "OTP expired. Please request a new OTP."
            };
        }

        const submittedHash = hashOtp(validOtp);

        if (submittedHash !== pendingUser.otpHash) {
            return {
                success: false,
                error: "Invalid OTP."
            };
        }

        const sessionRes = createSessionKey();
        const key = sessionRes?.pinkey;

        if (!key) {
            throw new Error("Session key generation failed.");
        }

        const insertedUser = await Users.insertOne({
            email: validEmail,
            username: pendingUser.name,
            name: pendingUser.name,
            password: pendingUser.password,
            createdAt: new Date(),
            key
        });

        await UnverifiedUsers.deleteOne({
            _id: pendingUser._id
        });

        return {
            success: true,
            message: "Account Created Successfully.",
            user: {
                id: insertedUser.insertedId.toString(),
                username: pendingUser.name,
                name: pendingUser.name,
                email: validEmail,
                key
            }
        };

    } catch (error) {
        console.error("OTP Verification Error:", error);

        return {
            success: false,
            error: "OTP verification failed. Please try again."
        };
    }
}
