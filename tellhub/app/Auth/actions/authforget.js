"use server";
import { getDb } from "@/lib/mongodb";
import bcrypt from "bcryptjs";
import { sendOtpToEmail } from "@/lib/otp";

export async function forgetPassword({ email }) {
    try {
        if (!email) {
            return { success: false, error: "Email is Required" };
        }

        const validEmail = email.toLowerCase().trim();
        const db = await getDb();
        const Users = db.collection("Users");
        const UnverifedLogin = db.collection("UnverifedLogin");
        const Existe = await UnverifedLogin.findOne({ email: validEmail });
        if (Existe) {
            return { success: false, error: "OTP already sent. Please verify your email to continue" };
        }

        const Valid = await Users.findOne({ email: validEmail });
        if (!Valid) {
            return { success: false, error: "No Account Found With Email" };
        }

        // 5. OTP send karein
        const otpRes = await sendOtpToEmail(validEmail);
        if (!otpRes.success) {
            return { success: false, error: "Failed to verify your identity" };
        }

        // 6. Sirf validEmail aur OTP save karein
        await UnverifedLogin.createIndex({ createdAt: 1 }, { expireAfterSeconds: 300 });
        await UnverifedLogin.insertOne({
            email: validEmail,
            otp: String(otpRes.otp),
            createdAt: new Date(),
        });

        return { success: true, message: "Entry OTP to Reset Password" };
    } catch (error) {
        console.error("Reset Password UnSuccessful", error);
        return { success: false, error: "Falied to Reset Password. Try again Later" };
    }
}

export async function resetPasswordWithOtp({ NewPassword, otp, email }) {
    try {
        if (!otp || !NewPassword || !email) {
            return { success: false, error: "OTP is required" };
        }

        const validEmail = email.toLowerCase().trim();
        const validPassword = await bcrypt.hash(NewPassword, 10);
        const db = await getDb();
        const Users = db.collection("Users");
        const UnverifedLogin = db.collection("UnverifedLogin");

        // 1. UnverifedLogin mein OTP verify karein
        const ValidOtp = await UnverifedLogin.findOne({
            email: validEmail,
            otp: String(otp).trim(),
        });

        if (!ValidOtp) {
            return { success: false, error: "Invalid or expired OTP." };
        }

        const user = await Users.findOne({ email: validEmail });
        if (!user) {
            return { success: false, error: "User account not found." };
        }

        // 3. Temporary OTP record delete karein
        await UnverifedLogin.deleteMany({ email: validEmail });
         await Users.updateOne({ email: validEmail }, { $set: { password: validPassword } })

        return {
            success: true,
            message: "Password reset successful! Please login.",
            user: {
                id: user._id.toString(),
                username: user.username,
                email: user.email,
            },
        };
    } catch (error) {
        console.error("Verify Login Error:", error);
        return { success: false, error: "Error in Reseting Password, please try again later." };
    }
}
