"use server";

import { getDb } from "@/lib/mongodb";

export async function SendNewMessage({ senderName, senderEmail, receiverEmail, text, time }) {
    try {
        if (!senderEmail?.trim() || !receiverEmail?.trim() || !text?.trim() || !time) {
            return {
                success: false,
                error: "Message is required",
            };
        }

        const validSenderEmail = senderEmail.toLowerCase().trim();
        const validReceiverEmail = receiverEmail.toLowerCase().trim();

        const db = await getDb();
        const Users = db.collection("Users");
        const Messages = db.collection("Messages");

        const existingSender = await Users.findOne({ email: validSenderEmail });
        if (!existingSender) {
            return { success: false, error: "SignUp or login again" };
        }

        const existingReceiver = await Users.findOne({ email: validReceiverEmail });
        if (!existingReceiver) {
            return { success: false, error: "Receiver email is invalid or Changed" };
        }

        const newMsg = {
            senderEmail: validSenderEmail,
            receiverEmail: validReceiverEmail,
            senderName: senderName || existingSender.name || "User",
            text: text.trim(),
            time,
            createdAt: new Date(),
        };

        await Messages.insertOne(newMsg);

        return {
            success: true,
            message: "Message sent successfully",
        };
    } catch (error) {
        console.error("Message Not Send:", error);
        return {
            success: false,
            error: "Network error",
        };
    }
}
