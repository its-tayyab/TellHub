"use client";

import { useState } from "react";
import { Mail, Plus, UserPlus, Users, X } from "lucide-react";
import { showAlert } from "@/lib/alert";
import { AddContact as addContactAction } from "@/app/AddContact/actionAdd";
import "@/styles/AddContact.css";


export default function AddContact({
    isOpen,
    onClose,
    myEmail,
    sessionKey,
    onContactAdded,
    onUnauthorized,
}) {
    const [contactName, setContactName] = useState("");
    const [contactEmail, setContactEmail] = useState("");
    const [addingContact, setAddingContact] = useState(false);

    if (!isOpen) return null;

    async function handleAddContact(e) {
        e.preventDefault();

        const email = (myEmail || localStorage.getItem("tellhub_email") || "").trim();
        const key = (sessionKey || localStorage.getItem("tellhub_key") || "").trim();
        const cleanName = contactName.trim();
        const cleanEmail = contactEmail.trim().toLowerCase();

        if (!cleanName || !cleanEmail) {
            showAlert("All fields are required");
            return;
        }

        if (!email || !key) {
            showAlert("Please log in again");
            onUnauthorized?.();
            return;
        }

        try {
            setAddingContact(true);

            const res = await addContactAction({
                myEmail: email,
                key,
                ContactEmail: cleanEmail,
                ContactName: cleanName,
            });

            if (res.success) {
                onContactAdded?.({
                    name: cleanName,
                    email: cleanEmail,
                    lastMessage: "",
                    lastMessageTime: null,
                    unreadCount: 0,
                });

                showAlert(res.message || "Contact added");
                setContactName("");
                setContactEmail("");
                onClose();
            } else {
                showAlert(res.error || "Could not add contact");
            }
        } catch (error) {
            console.error("Add Contact Error:", error);
            showAlert("Could not add contact");
        } finally {
            setAddingContact(false);
        }
    }

    return (
        <div
            className="th-modal-overlay"
            onClick={() => {
                if (!addingContact) onClose();
            }}
        >
            <div className="th-add-modal" onClick={(e) => e.stopPropagation()}>
                <div className="th-modal-header">
                    <div className="th-modal-heading">
                        <div className="th-modal-icon">
                            <UserPlus size={22} />
                        </div>
                        <div>
                            <h2>Add Contact</h2>
                            <p>Connect with someone on TellHub.</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="th-modal-close"
                        onClick={onClose}
                        disabled={addingContact}
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleAddContact}>
                    <div className="th-form-group">
                        <label htmlFor="contactName">Contact Name</label>
                        <div className="th-input-wrapper">
                            <Users size={18} />
                            <input
                                id="contactName"
                                type="text"
                                placeholder="Enter contact name"
                                value={contactName}
                                onChange={(e) => setContactName(e.target.value)}
                                required
                                disabled={addingContact}
                            />
                        </div>
                    </div>

                    <div className="th-form-group">
                        <label htmlFor="contactEmail">Email Address</label>
                        <div className="th-input-wrapper">
                            <Mail size={18} />
                            <input
                                id="contactEmail"
                                type="email"
                                placeholder="example@email.com"
                                value={contactEmail}
                                onChange={(e) => setContactEmail(e.target.value)}
                                required
                                disabled={addingContact}
                            />
                        </div>
                    </div>

                    <div className="th-modal-actions">
                        <button
                            type="button"
                            className="th-cancel-button"
                            onClick={onClose}
                            disabled={addingContact}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="th-submit-button"
                            disabled={addingContact}
                        >
                            {addingContact ? (
                                <>
                                    <span className="th-button-spinner" />
                                    Adding...
                                </>
                            ) : (
                                <>
                                    <Plus size={17} />
                                    Add Contact
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
