"use server";

import { getDb } from "@/lib/mongodb";

export async function RenderUserCalls(email, sessionKey) {
    try {
        if (!email || !sessionKey) {
            return { success: false, calls: [], error: "Session missing" };
        }

        const validEmail = email.toLowerCase().trim();
        const db = await getDb();
        const Users = db.collection("Users");

        const user = await Users.findOne(
            { email: validEmail, key: sessionKey },
            { projection: { Calls: 1, calls: 1, contacts: 1 } }
        );

        if (!user) {
            return { success: false, calls: [], error: "Please log in again" };
        }

        const rawCalls = user.Calls || user.calls || [];
        const calls = Array.isArray(rawCalls)
            ? JSON.parse(JSON.stringify(rawCalls))
            : [];

        return { success: true, calls, error: "" };
    } catch (error) {
        console.error("Calls Fetch Error:", error);
        return { success: false, calls: [], error: "Failed to load call history" };
    }
}
