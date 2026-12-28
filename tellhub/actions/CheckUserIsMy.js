"use server";

import { getDb } from "@/lib/mongodb";

export async function CheckUserIsMy({ myEmail, otherEmail }) {
    try {
        if (!myEmail?.trim() || !otherEmail?.trim()) {
            return {
                success: false,
                error: "Emails are required",
            };
        }

        const cleanMyEmail = myEmail.trim().toLowerCase();
        const cleanOtherEmail = otherEmail.trim().toLowerCase();

        const db = await getDb();
        const Users = db.collection("Users");

        // Apne user document ke andar contacts array mein check karein
        // Note: Agar aapke DB mein field ka naam 'Contacts' (capital C) hai to 'Contacts.email' likhein
        const isInContacts = await Users.findOne({
            email: cleanMyEmail,
            "contacts.email": cleanOtherEmail,
        });

        if (!isInContacts) {
            // Jab user contact mein NA ho tab true return karega
            return {
                success: true,
                message: "This User is not from your Contacts",
            };
        }

        return {
            success: false,
            message: "User is already in your contacts",
        };
    } catch (error) {
        console.error("CheckUserIsMy Error:", error);
        return {
            success: false,
            error: "Network error",
        };
    }
}
