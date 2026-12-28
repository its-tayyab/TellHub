"use server";

import { getDb } from "@/lib/mongodb";

export async function SaveCallLog({
    callerEmail,
    callerName,
    receiverEmail,
    receiverName,
    duration,
}) {
    try {
        if (!callerEmail || !receiverEmail) {
            return { success: false, error: "Caller and receiver emails required" };
        }

        const cleanCaller = callerEmail.toLowerCase().trim();
        const cleanReceiver = receiverEmail.toLowerCase().trim();

        const db = await getDb();
        const Users = db.collection("Users");

        const callRecord = {
            callerEmail: cleanCaller,
            callerName: callerName || cleanCaller,
            receiverEmail: cleanReceiver,
            receiver: receiverName || cleanReceiver,
            Date: new Date().toISOString(),
            duration: duration || "Missed / No Answer",
        };

        // Caller aur Receiver dono ki Calls history mein push karein
        await Users.updateMany(
            { email: { $in: [cleanCaller, cleanReceiver] } },
            { $push: { Calls: callRecord } }
        );

        return { success: true };
    } catch (error) {
        console.error("SaveCallLog Error:", error);
        return { success: false, error: "Could not save call history" };
    }
}
