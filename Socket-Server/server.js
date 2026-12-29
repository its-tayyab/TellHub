import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Health Check Route (Hostless / Render ke liye zaroori)
app.get("/", (req, res) => {
    res.status(200).send("TellHub Socket Server is running!");
});

// 1. MongoDB Connection (.env se)
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
    console.error("ERROR: MONGO_URI environment variable missing hai!");
    process.exit(1);
}

mongoose
    .connect(MONGO_URI)
    .then(() => console.log("Socket Server connected to MongoDB"))
    .catch((err) => console.error("MongoDB connection error:", err));

const User =
    mongoose.models.User ||
    mongoose.model("User", new mongoose.Schema({}, { strict: false }), "Users");

// Allowed Origins list
const allowedOrigins = [
    "https://tell-hub-icty.vercel.app",
    "https://tell-hub-eight.vercel.app",
    "http://localhost:3000",
];

if (process.env.CLIENT_URL) {
    allowedOrigins.push(process.env.CLIENT_URL.replace(/\/$/, ""));
}

const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true,
    },
    allowEIO3: true,
});

// Online users ke emails store karne ke liye
const onlineUsers = new Set();

// 2. Socket.IO Authentication Middleware
io.use(async (socket, next) => {
    try {
        const { email, sessionKey } = socket.handshake.auth || {};

        if (!email || !sessionKey) {
            return next(new Error("All Fields are Required"));
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail,
            $or: [{ sessionKey: sessionKey }, { key: sessionKey }],
        });

        if (!user) {
            console.log(`Rejected unauthorized socket attempt: ${cleanEmail}`);
            return next(new Error("Unauthorized: User not found in DB"));
        }

        socket.email = cleanEmail;
        socket.userName = user.name || user.username || cleanEmail;

        next();
    } catch (err) {
        console.error("Socket Auth Error:", err);
        next(new Error("Internal Server Error"));
    }
});

// 3. Verified Connection
io.on("connection", (socket) => {
    socket.join(socket.email);
    onlineUsers.add(socket.email);
    console.log(`${socket.email} verified & online`, socket.id);

    // Baqi sab ko batayein ke yeh user online ho gaya hai
    socket.broadcast.emit("user_online", { email: socket.email });

    // Jab frontend kisi contact ka online status pooche
    socket.on("check_online", (targetEmail) => {
        const clean = targetEmail?.trim().toLowerCase();
        socket.emit("user_status", {
            email: clean,
            online: onlineUsers.has(clean),
        });
    });

    // Private message bhejna
    socket.on("send_message", (data) => {
        const receiver = data?.receiverEmail?.trim().toLowerCase();
        if (!receiver || !data?.text) return;

        const payload = {
            senderEmail: socket.email,
            senderName: data.senderName || socket.userName,
            receiverEmail: receiver,
            text: data.text,
            time: data.time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        console.log(`Message from ${socket.email} -> ${receiver}`);
        io.to(receiver).emit("receive_message", payload);
    });

    // Voice Call: Caller -> Receiver ko Peer ID bhejna (Offline check ke saath)
    socket.on("voice_call", ({ toEmail, callerName, peerId }) => {
        const receiver = toEmail?.trim().toLowerCase();
        if (!receiver) return;

        if (!onlineUsers.has(receiver)) {
            socket.emit("voice_call_offline", {
                toEmail: receiver,
                reason: "User is currently offline",
            });
            return;
        }

        console.log(`Voice call from ${socket.email} -> ${receiver}`);
        io.to(receiver).emit("incoming_voice_call", {
            fromEmail: socket.email,
            callerName: callerName || socket.userName,
            peerId,
        });
    });

    // Voice Call: Reject ya End karna
    socket.on("end_voice_call", ({ toEmail }) => {
        const target = toEmail?.trim().toLowerCase();
        if (!target) return;

        io.to(target).emit("voice_call_ended", {
            fromEmail: socket.email,
        });
    });

    // Disconnect hone par list se hata dein
    socket.on("disconnect", () => {
        onlineUsers.delete(socket.email);
        console.log(`${socket.email} is offline`, socket.id);
        socket.broadcast.emit("user_offline", { email: socket.email });
    });
});

const PORT = process.env.PORT || 4000;

httpServer.listen(PORT, () => {
    console.log(`Socket Server chal raha hai: port ${PORT}`);
});
