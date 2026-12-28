"use client";

import { MessageSquare, UserPlus } from "lucide-react";

export default function Mamu({ onOpenAddContact }) {
    return (
        <div className="th-welcome-card">
            <div className="th-welcome-icon">
                <MessageSquare size={28} strokeWidth={1.7} />
            </div>

            <h2>
                Welcome to <span>TellHub</span>
            </h2>

            <p>Select a conversation from the left or add a new contact.</p>

            <button
                type="button"
                className="th-empty-add"
                onClick={onOpenAddContact}
            >
                <UserPlus size={17} />
                Add New Contact
            </button>
        </div>
    );
}
