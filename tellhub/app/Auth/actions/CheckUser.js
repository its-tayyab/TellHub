"use server";

import { getDb } from "@/lib/mongodb";

export async function Check({ email, key }) {
    try {
        if (!email || !key) {
            return { success: false, error: "Please log in again" };
        }

        const cleanEmail = email.toLowerCase().trim();
        const db = await getDb();
        const Users = db.collection("Users");

        const user = await Users.findOne(
            { email: cleanEmail, key },
            { projection: { _id: 1, username: 1, email: 1, contacts: 1 } }
        );

        if (!user) {
            return { success: false, error: "Please log in again" };
        }

        const contacts = Array.isArray(user.contacts)
            ? user.contacts.map((c) => ({
                name: c.name,
                email: c.email,
                lastMessage: c.lastMessage || "",
                lastMessageTime: c.lastMessageTime
                    ? new Date(c.lastMessageTime).toISOString()
                    : null,
                unreadCount: c.unreadCount || 0,
            }))
            : [];

        return {
            success: true,
            user: {
                id: user._id.toString(),
                username: user.username,
                email: user.email,
            },
            contacts,
        };
    } catch (error) {
        console.error("CheckUser Error:", error);
        return { success: false, error: "Please log in again" };
    }
}
