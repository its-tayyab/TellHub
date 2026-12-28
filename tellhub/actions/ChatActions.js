"use server";
import { getDb } from "@/lib/mongodb";

export async function RenderUserContacts(email, sessionKey) {
    try {
        if (!email || !sessionKey) {
            return { success: false, contacts: [], error: "Session missing" };
        }

        const validEmail = email.toLowerCase().trim();
        const db = await getDb();
        const Users = db.collection("Users");
        const Messages = db.collection("Messages");

        const user = await Users.findOne({ email: validEmail, key: sessionKey });
        if (!user) {
            return { success: false, contacts: [], error: "Please Login Again" };
        }

        // 1. Saved contacts list
        const savedContacts = Array.isArray(user.contacts) ? user.contacts : [];
        const contactMap = new Map();

        for (const c of savedContacts) {
            if (!c?.email) continue;
            const cEmail = c.email.toLowerCase().trim();
            contactMap.set(cEmail, {
                name: c.name || cEmail,
                email: cEmail,
                lastMessage: c.lastMessage || "",
                isSaved: true,
            });
        }

        // 2. Messages collection se non-contact chaters dhoondein
        const userMessages = await Messages.find({
            $or: [{ senderEmail: validEmail }, { receiverEmail: validEmail }],
        })
            .sort({ createdAt: -1 })
            .toArray();

        for (const msg of userMessages) {
            const otherEmail =
                msg.senderEmail === validEmail ? msg.receiverEmail : msg.senderEmail;

            if (!otherEmail || otherEmail === validEmail) continue;

            if (!contactMap.has(otherEmail)) {
                // Non-contact user add karein
                contactMap.set(otherEmail, {
                    name: msg.senderEmail === otherEmail ? msg.senderName || otherEmail : otherEmail,
                    email: otherEmail,
                    lastMessage: msg.text || "",
                    isSaved: false,
                });
            } else if (!contactMap.get(otherEmail).lastMessage && msg.text) {
                // Agar saved contact ka lastMessage khali hai to latest message dikhayein
                contactMap.get(otherEmail).lastMessage = msg.text;
            }
        }

        const allChats = Array.from(contactMap.values());

        return {
            success: true,
            contacts: JSON.parse(JSON.stringify(allChats)),
            error: "",
        };
    } catch (error) {
        console.error("Contacts Fetch Error:", error);
        return { success: false, contacts: [], error: "Error loading contacts" };
    }
}
