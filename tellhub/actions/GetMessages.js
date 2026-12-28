"use server";

import { getDb } from "@/lib/mongodb";

export async function getOldMessages({ myEmail, chaterEmail, sessionKey }) {
    try {
        if (!myEmail || !chaterEmail || !sessionKey) {
            return { success: false, messages: [], error: "Missing session or contact" };
        }

        const validMyEmail = myEmail.toLowerCase().trim();
        const validChaterEmail = chaterEmail.toLowerCase().trim();

        const db = await getDb();
        const Users = db.collection("Users");
        const Messages = db.collection("Messages");

        // Verify user session
        const user = await Users.findOne({ email: validMyEmail, key: sessionKey });
        if (!user) {
            return { success: false, messages: [], error: "Session expired" };
        }

        // Dono taraf ke messages fetch karein (My -> Chater aur Chater -> My)
        const chatHistory = await Messages.find({
            $or: [
                { senderEmail: validMyEmail, receiverEmail: validChaterEmail },
                { senderEmail: validChaterEmail, receiverEmail: validMyEmail },
            ],
        })
            .sort({ createdAt: 1 })
            .toArray();

        return {
            success: true,
            messages: JSON.parse(JSON.stringify(chatHistory)),
            error: "",
        };
    } catch (error) {
        console.error("Load Messages Error:", error);
        return {
            success: false,
            messages: [],
            error: "Connection error",
        };
    }
}
