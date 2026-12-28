"use server";

import { getDb } from "@/lib/mongodb";
import { sendOtpToEmail } from "@/lib/otp"; // Apni lib file ka exact naam yahan check kar lein

// 1. User ka Personal PIN set ya update karna
export async function setPersonalChatPin({ myEmail, pin }) {
    try {
        if (!myEmail || !pin || pin.length !== 4) {
            return { success: false, error: "4-digit PIN is required" };
        }

        const db = await getDb();
        await db.collection("Users").updateOne(
            { email: myEmail.toLowerCase().trim() },
            { $set: { chatPin: pin } }
        );

        return { success: true, message: "Personal PIN saved!" };
    } catch (error) {
        console.error("Set PIN Error:", error);
        return { success: false, error: "Could not save PIN" };
    }
}

// 2. Kisi Chat ko Personal Chats mein Lock / Unlock karna
export async function toggleLockChat({ myEmail, chaterEmail, lock = true }) {
    try {
        const db = await getDb();
        const me = myEmail.toLowerCase().trim();
        const target = chaterEmail.toLowerCase().trim();

        const updateQuery = lock
            ? { $addToSet: { lockedChats: target } }
            : { $pull: { lockedChats: target } };

        await db.collection("Users").updateOne({ email: me }, updateQuery);

        return {
            success: true,
            message: lock ? "Moved to Personal Chats" : "Removed from Personal Chats",
        };
    } catch (error) {
        console.error("Toggle Lock Error:", error);
        return { success: false, error: "Failed to update chat lock" };
    }
}

// 3. PIN Verify karna
export async function verifyPersonalPin({ myEmail, enteredPin }) {
    try {
        const db = await getDb();
        const user = await db.collection("Users").findOne({
            email: myEmail.toLowerCase().trim(),
        });

        if (!user) return { success: false, error: "User not found" };

        if (!user.chatPin) {
            return { success: false, needsSetup: true, error: "Create your 4-digit PIN first" };
        }

        if (user.chatPin !== enteredPin) {
            return { success: false, error: "Wrong PIN! Try again" };
        }

        return {
            success: true,
            lockedChats: user.lockedChats || [],
        };
    } catch (error) {
        console.error("Verify PIN Error:", error);
        return { success: false, error: "Verification failed" };
    }
}

// 4. Forgot PIN -> Brevo (sendOtpToEmail) ke zariye 6-digit OTP bhejna
export async function sendPinResetOtp({ myEmail }) {
    try {
        const cleanEmail = myEmail?.toLowerCase().trim();
        if (!cleanEmail) return { success: false, error: "Email is required" };

        const db = await getDb();
        const Users = db.collection("Users");
        const user = await Users.findOne({ email: cleanEmail });

        if (!user) return { success: false, error: "User not found" };

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes valid

        await Users.updateOne(
            { email: cleanEmail },
            { $set: { pinResetOtp: otp, pinResetOtpExpiry: otpExpiry } }
        );

        // Aapka existing Brevo function call ho raha hai
        const mailRes = await sendOtpToEmail(cleanEmail, otp);

        if (!mailRes.success) {
            return { success: false, error: mailRes.error || "Failed to send OTP" };
        }

        return { success: true, message: "OTP sent to your email" };
    } catch (error) {
        console.error("Send OTP Error:", error);
        return { success: false, error: "Failed to send OTP email" };
    }
}

// 5. OTP Verify karke Naya PIN Set karna
export async function resetPinWithOtp({ myEmail, otp, newPin }) {
    try {
        const cleanEmail = myEmail?.toLowerCase().trim();
        if (!cleanEmail || !otp || !newPin || newPin.length !== 4) {
            return { success: false, error: "Valid OTP and 4-digit PIN required" };
        }

        const db = await getDb();
        const Users = db.collection("Users");
        const user = await Users.findOne({ email: cleanEmail });

        if (!user || user.pinResetOtp !== otp.trim()) {
            return { success: false, error: "Invalid OTP" };
        }

        if (new Date() > new Date(user.pinResetOtpExpiry)) {
            return { success: false, error: "OTP expired. Request a new one" };
        }

        await Users.updateOne(
            { email: cleanEmail },
            {
                $set: { chatPin: newPin },
                $unset: { pinResetOtp: "", pinResetOtpExpiry: "" },
            }
        );

        return { success: true, message: "New PIN set successfully!" };
    } catch (error) {
        console.error("Reset PIN Error:", error);
        return { success: false, error: "Failed to reset PIN" };
    }
}

// 6. Initial load par user ki lockedChats aur chatPin status check karna
export async function getUserLockMeta(myEmail) {
    try {
        if (!myEmail) return { lockedChats: [], hasPin: false };
        const db = await getDb();
        const user = await db.collection("Users").findOne({
            email: myEmail.toLowerCase().trim(),
        });
        return {
            lockedChats: user?.lockedChats || [],
            hasPin: !!user?.chatPin,
        };
    } catch {
        return { lockedChats: [], hasPin: false };
    }
}
