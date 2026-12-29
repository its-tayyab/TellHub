import { io } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

export const socket = io(SOCKET_URL, {
    autoConnect: false,
    transports: ["polling", "websocket"], // Hostless proxy ke liye polling pehle zaroori hai
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
});

// Debugging ke liye exact error console mein dikhayein
socket.on("connect_error", (err) => {
    console.error("Socket Connection Error:", err.message);
});

// 1. Browser Notification ki permission lene ka function
export function requestNotificationPermission() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") {
        Notification.requestPermission();
    }
}

if (typeof window !== "undefined") {
    window.addEventListener("click", requestNotificationPermission, { once: true });
}

// 2. Message Browser Notification dikhane ka function
export function showBrowserNotification(newMsg, onNotificationClick) {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    if (Notification.permission === "granted") {
        const title = newMsg.senderName || newMsg.senderEmail || "New Message";
        const notification = new Notification(`TellHub • ${title}`, {
            body: newMsg.text,
            icon: "/favicon.ico",
            tag: newMsg.senderEmail,
        });

        notification.onclick = () => {
            window.focus();
            if (onNotificationClick) {
                onNotificationClick(newMsg);
            }
            notification.close();
        };
    }
}

// 3. Message Sound (public/ringtone.wav) bajane ka function
export function playRingtone() {
    if (typeof window === "undefined") return;
    try {
        const audio = new Audio("/ringtone.wav");
        audio.currentTime = 0;
        audio.play().catch((err) => {
            console.warn("Message ringtone blocked:", err);
        });
    } catch (error) {
        console.error("Audio error:", error);
    }
}

// 4. Socket connect karne ke liye
export function connectSocket(myEmail, sessionKey) {
    if (!myEmail || !sessionKey) return;
    requestNotificationPermission();
    if (!socket.connected) {
        socket.auth = { email: myEmail.toLowerCase().trim(), sessionKey };
        socket.connect();
    }
}

// 5. Socket disconnect karne ke liye
export function disconnectSocket() {
    if (socket.connected) {
        socket.disconnect();
    }
}

// 6. Real-time message bhejne ka function
export function SendSocketMessage(msgObj) {
    if (!socket.connected) {
        socket.connect();
    }
    socket.emit("send_message", msgObj);
}

// 7. Message receive par ringtone.wav + Browser Notification + UI update
export function subscribeToMessages(
    onMessageReceived,
    activeChaterEmail = null,
    onNotificationClick = null
) {
    socket.off("receive_message");
    socket.on("receive_message", (newMsg) => {
        playRingtone();

        const isTabHidden = document.hidden;
        const isDifferentChat = activeChaterEmail !== newMsg.senderEmail?.toLowerCase().trim();

        if (isTabHidden || isDifferentChat) {
            showBrowserNotification(newMsg, onNotificationClick);
        }

        onMessageReceived(newMsg);
    });
}

// 8. Contact ka live online status check aur track karna
export function subscribeToOnlineStatus(targetEmail, onStatusChange) {
    if (!targetEmail) return;
    const cleanTarget = targetEmail.toLowerCase().trim();

    socket.emit("check_online", cleanTarget);

    socket.off("user_status");
    socket.off("user_online");
    socket.off("user_offline");

    socket.on("user_status", ({ email, online }) => {
        if (email === cleanTarget) onStatusChange(online);
    });

    socket.on("user_online", ({ email }) => {
        if (email === cleanTarget) onStatusChange(true);
    });

    socket.on("user_offline", ({ email }) => {
        if (email === cleanTarget) onStatusChange(false);
    });
}

// 9. Call Ringtone (public/ringtone.mp3 loop) & Browser Call Notification
let callAudio = null;

export function startCallRingtone() {
    if (typeof window === "undefined") return;
    stopCallRingtone();
    try {
        callAudio = new Audio("/ringtone.mp3");
        callAudio.loop = true;
        callAudio.currentTime = 0;
        callAudio.play().catch((err) => {
            console.warn("Call ringtone blocked by browser:", err);
        });
    } catch (error) {
        console.error("Call ringtone error:", error);
    }
}

export function stopCallRingtone() {
    if (callAudio) {
        callAudio.pause();
        callAudio.currentTime = 0;
        callAudio = null;
    }
}

export function showCallBrowserNotification(callerName, callerEmail) {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "granted") {
        const notif = new Notification("TellHub • Incoming Voice Call", {
            body: `${callerName || callerEmail} is calling you...`,
            icon: "/favicon.ico",
            tag: "tellhub-incoming-call",
            requireInteraction: true,
        });

        notif.onclick = () => {
            window.focus();
            notif.close();
        };
    }
}
