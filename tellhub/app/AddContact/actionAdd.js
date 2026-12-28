"use server";

import { getDb } from "@/lib/mongodb";
import { Check } from "../Auth/actions/CheckUser";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function AddContact({ myEmail, key, ContactEmail, ContactName }) {
    try {
        if (!myEmail || !ContactEmail || !ContactName?.trim()) {
            return {
                success: false,
                error: "All fields are required",
            };
        }

        const cleanMyEmail = myEmail.toLowerCase().trim();
        const cleanContactEmail = ContactEmail.toLowerCase().trim();
        const cleanContactName = ContactName.trim();

        if (!EMAIL_REGEX.test(cleanContactEmail)) {
            return {
                success: false,
                error: "Invalid email address",
            };
        }

        if (cleanMyEmail === cleanContactEmail) {
            return {
                success: false,
                error: "Cannot add yourself",
            };
        }

        const auth = await Check({ email: cleanMyEmail, key });
        if (!auth?.success) {
            return {
                success: false,
                error: "Please log in again",
            };
        }

        const db = await getDb();
        const UsersCol = db.collection("Users");

        const verifyUser = await UsersCol.findOne(
            { email: cleanContactEmail },
            { projection: { _id: 1 } }
        );
        if (!verifyUser) {
            return {
                success: false,
                error: "User not on TellHub",
            };
        }

        const updateResult = await UsersCol.updateOne(
            {
                email: cleanMyEmail,
                "contacts.email": { $ne: cleanContactEmail },
            },
            {
                $push: {
                    contacts: {
                        name: cleanContactName,
                        email: cleanContactEmail,
                        lastMessage: "",
                        lastMessageTime: null,
                        unreadCount: 0,
                        createdAt: new Date(),
                    },
                },
            }
        );

        if (updateResult.matchedCount === 0) {
            return {
                success: false,
                error: "Already in contacts",
            };
        }

        return {
            success: true,
            message: "Contact added",
        };
    } catch (error) {
        console.error("Contact Saving Error:", error);
        return {
            success: false,
            error: "Could not add contact",
        };
    }
}
