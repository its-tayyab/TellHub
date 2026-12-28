"use client";
import { useState } from "react";
import { Send } from "lucide-react";

export default function ChatInput({ onSend }) {
    const [text, setText] = useState("");

    function handleSubmit(e) {
        e.preventDefault();
        const clean = text.trim();
        if (!clean) return;

        onSend?.(clean);
        setText("");
    }

    return (
        <form className="th-chat-input-bar" onSubmit={handleSubmit}>
            <input
                type="text"
                className="th-chat-input"
                placeholder="Type a message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
            />

            <button type="submit" className="th-send-btn" title="Send">
                <Send size={18} />
            </button>
        </form>
    );
}
