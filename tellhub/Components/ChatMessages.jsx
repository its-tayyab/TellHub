"use client";

import { useEffect, useRef } from "react";

export default function ChatMessages({ messages, myEmail }) {
    const bottomRef = useRef(null);
    const isInitialLoad = useRef(true);

    useEffect(() => {
        if (messages.length === 0) {
            isInitialLoad.current = true;
        }
    }, [messages.length]);

    useEffect(() => {
        if (!bottomRef.current || messages.length === 0) return;

        if (isInitialLoad.current) {
            bottomRef.current.scrollIntoView({ behavior: "instant" });
            isInitialLoad.current = false;
        } else {
            bottomRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages]);

    const cleanMyEmail = myEmail?.toLowerCase().trim();

    return (
        <div className="th-chat-messages">
            {messages.map((msg, index) => {
                const isMe = msg.senderEmail?.toLowerCase().trim() === cleanMyEmail;
                return (
                    <div
                        key={msg._id || index}
                        className={`th-msg-row ${isMe ? "sent" : "received"}`}
                    >
                        <div className={`th-msg-bubble ${isMe ? "sent" : "received"}`}>
                            <p className="th-msg-text">{msg.text}</p>
                            <span className="th-msg-time">{msg.time}</span>
                        </div>
                    </div>
                );
            })}
            <div ref={bottomRef} />
        </div>
    );
}
