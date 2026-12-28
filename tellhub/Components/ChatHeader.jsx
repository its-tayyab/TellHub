"use client";
import { ArrowLeft, MessageSquareX, PhoneCall } from "lucide-react";

export default function ChatHeader({
    chaterName,
    chaterEmail,
    onBack,
    onCall,
    onClearChat,
    isOnline
}) {
    const displayName = chaterName || chaterEmail || "User";
    const initial = displayName.trim().charAt(0).toUpperCase();

    return (
        <div className="th-chat-header-bar">
            <div className="th-header-left">
                <button
                    type="button"
                    className="th-icon-btn"
                    onClick={() => onBack?.()}
                    title="Back"
                >
                    <ArrowLeft size={20} />
                </button>

                <div className="dp">{initial}</div>

                <div className="header-info">
                    <p className="name">{displayName}</p>
                    <p className="email" style={{ color: isOnline ? "#16a34a" : "#71717a" }}>
                        {isOnline ? "● Online" : chaterEmail}
                    </p>
                </div>
            </div>

            <div className="th-header-actions">
                <button
                    type="button"
                    className="th-icon-btn"
                    onClick={() => onCall?.()}
                    title="Voice Call"
                >
                    <PhoneCall size={19} />
                </button>

                <button
                    type="button"
                    className="th-icon-btn danger"
                    onClick={() => onClearChat?.()}
                    title="Clear Chat"
                >
                    <MessageSquareX size={19} />
                </button>
            </div>
        </div>
    );
}
