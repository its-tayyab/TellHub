"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Unlock, ArrowLeft, ShieldCheck, KeyRound, Mail } from "lucide-react";
import { RenderUserContacts } from "@/actions/ChatActions";
import {
    verifyPersonalPin,
    setPersonalChatPin,
    toggleLockChat,
    getUserLockMeta,
    sendPinResetOtp,
    resetPinWithOtp,
} from "@/actions/ChatLock";
import { socket } from "@/lib/socket";
import { showAlert } from "@/lib/alert";

export default function ChatRender({
    myEmail,
    myName,
    sessionKey,
    currentWindow,
    lastSentMsg,
    onSelectContact,
    onOpenAddModal,
    newContact,
}) {
    const [result, setResult] = useState({ success: true, contacts: [], error: "" });
    const [loading, setLoading] = useState(true);
    const [activeEmail, setActiveEmail] = useState("");
    const [unreadDots, setUnreadDots] = useState({});

    const [lockedList, setLockedList] = useState([]);
    const [hasPin, setHasPin] = useState(false);
    const [showPersonalFolder, setShowPersonalFolder] = useState(false);
    const [pendingLockEmail, setPendingLockEmail] = useState(null);

    const [modalMode, setModalMode] = useState("closed");
    const [pinDigits, setPinDigits] = useState(["", "", "", ""]);
    const [otpInput, setOtpInput] = useState("");
    const [busy, setBusy] = useState(false);
    const inputRefs = useRef([]);

    const currentWindowRef = useRef(currentWindow);
    useEffect(() => {
        currentWindowRef.current = currentWindow;
    }, [currentWindow]);

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            const [res, meta] = await Promise.all([
                RenderUserContacts(myEmail, sessionKey),
                getUserLockMeta(myEmail),
            ]);
            if (!active) return;
            setResult(res);
            setLockedList((meta?.lockedChats || []).map((e) => e.toLowerCase().trim()));
            setHasPin(!!meta?.hasPin);
            setLoading(false);
        }
        if (myEmail) {
            load();
        }
        return () => {
            active = false;
        };
    }, [myEmail, sessionKey]);

    useEffect(() => {
        if (!newContact) return;
        const cleanNew = newContact.email?.toLowerCase().trim();
        setResult((prev) => {
            const filtered = prev.contacts.filter(
                (c) => c.email?.toLowerCase().trim() !== cleanNew
            );
            return {
                ...prev,
                success: true,
                contacts: [{ ...newContact, isSaved: true }, ...filtered],
            };
        });
    }, [newContact]);

    useEffect(() => {
        if (!lastSentMsg) return;
        const receiver = lastSentMsg.receiverEmail?.toLowerCase().trim();

        setResult((prev) => {
            const updated = prev.contacts.map((c) =>
                c.email?.toLowerCase().trim() === receiver
                    ? { ...c, lastMessage: `You: ${lastSentMsg.text}` }
                    : c
            );
            const target = updated.find((c) => c.email?.toLowerCase().trim() === receiver);
            const others = updated.filter((c) => c.email?.toLowerCase().trim() !== receiver);

            return {
                ...prev,
                contacts: target ? [target, ...others] : updated,
            };
        });
    }, [lastSentMsg]);

    useEffect(() => {
        const handleIncoming = (newMsg) => {
            const sender = newMsg.senderEmail?.toLowerCase().trim();
            const win = currentWindowRef.current;
            const openChatEmail =
                typeof win === "object" ? win?.chaterEmail?.toLowerCase().trim() : "";

            if (sender && sender !== openChatEmail) {
                setUnreadDots((prev) => ({ ...prev, [sender]: true }));
            }

            setResult((prev) => {
                const exists = prev.contacts.some(
                    (c) => c.email?.toLowerCase().trim() === sender
                );

                let updatedContacts;
                if (exists) {
                    updatedContacts = prev.contacts.map((c) =>
                        c.email?.toLowerCase().trim() === sender
                            ? { ...c, lastMessage: newMsg.text }
                            : c
                    );
                } else {
                    updatedContacts = [
                        {
                            email: sender,
                            name: newMsg.senderName || sender,
                            lastMessage: newMsg.text,
                            isSaved: false,
                        },
                        ...prev.contacts,
                    ];
                }

                const target = updatedContacts.find(
                    (c) => c.email?.toLowerCase().trim() === sender
                );
                const others = updatedContacts.filter(
                    (c) => c.email?.toLowerCase().trim() !== sender
                );

                return {
                    ...prev,
                    contacts: target ? [target, ...others] : updatedContacts,
                };
            });
        };

        socket.on("receive_message", handleIncoming);
        return () => socket.off("receive_message", handleIncoming);
    }, []);

    function getInitials(name, email) {
        return (name || email || "U").trim().charAt(0).toUpperCase();
    }

    function openPinModal(mode) {
        setPinDigits(["", "", "", ""]);
        setOtpInput("");
        setModalMode(mode);
        setTimeout(() => inputRefs.current[0]?.focus(), 60);
    }

    function handleDigitChange(index, value) {
        const digit = value.replace(/\D/g, "").slice(-1);
        const next = [...pinDigits];
        next[index] = digit;
        setPinDigits(next);

        if (digit && index < 3) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    function handleDigitKeyDown(index, e) {
        if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    }

    function handlePersonalBannerClick() {
        if (showPersonalFolder) {
            setShowPersonalFolder(false);
            return;
        }
        setPendingLockEmail(null);
        openPinModal(hasPin ? "unlock" : "create");
    }

    async function handleToggleLock(e, contactEmail, shouldLock) {
        e.stopPropagation();
        const cleanEmail = contactEmail.toLowerCase().trim();

        if (shouldLock && !hasPin) {
            setPendingLockEmail(cleanEmail);
            openPinModal("create");
            return;
        }

        const res = await toggleLockChat({
            myEmail,
            chaterEmail: cleanEmail,
            lock: shouldLock,
        });

        if (res.success) {
            setLockedList((prev) =>
                shouldLock
                    ? Array.from(new Set([...prev, cleanEmail]))
                    : prev.filter((item) => item !== cleanEmail)
            );
            showAlert(res.message);
        } else {
            showAlert(res.error);
        }
    }

    async function handlePinFormSubmit(e) {
        e.preventDefault();
        const fullPin = pinDigits.join("");
        if (fullPin.length !== 4) {
            showAlert("Please enter all 4 digits");
            return;
        }

        setBusy(true);

        if (modalMode === "create") {
            const res = await setPersonalChatPin({ myEmail, pin: fullPin });
            if (res.success) {
                setHasPin(true);
                showAlert("Personal PIN created!");

                if (pendingLockEmail) {
                    await toggleLockChat({
                        myEmail,
                        chaterEmail: pendingLockEmail,
                        lock: true,
                    });
                    setLockedList((prev) => Array.from(new Set([...prev, pendingLockEmail])));
                    setPendingLockEmail(null);
                    showAlert("Chat moved to Personal Chats");
                } else {
                    setShowPersonalFolder(true);
                }
                setModalMode("closed");
            } else {
                showAlert(res.error);
            }
            setBusy(false);
            return;
        }

        if (modalMode === "unlock") {
            const res = await verifyPersonalPin({ myEmail, enteredPin: fullPin });
            if (res.success) {
                setLockedList((res.lockedChats || []).map((e) => e.toLowerCase().trim()));
                setModalMode("closed");
                setShowPersonalFolder(true);
            } else if (res.needsSetup) {
                openPinModal("create");
            } else {
                showAlert(res.error || "Wrong PIN");
                setPinDigits(["", "", "", ""]);
                inputRefs.current[0]?.focus();
            }
        }

        setBusy(false);
    }

    async function handleForgotPinClick() {
        setBusy(true);
        const res = await sendPinResetOtp({ myEmail });
        setBusy(false);

        if (res.success) {
            showAlert("6-digit OTP sent to your email!");
            setPinDigits(["", "", "", ""]);
            setOtpInput("");
            setModalMode("otp");
        } else {
            showAlert(res.error || "Could not send OTP");
        }
    }

    async function handleOtpResetSubmit(e) {
        e.preventDefault();
        const newPin = pinDigits.join("");
        if (otpInput.trim().length !== 6 || newPin.length !== 4) {
            showAlert("Enter 6-digit OTP and new 4-digit PIN");
            return;
        }

        setBusy(true);
        const res = await resetPinWithOtp({
            myEmail,
            otp: otpInput,
            newPin,
        });
        setBusy(false);

        if (res.success) {
            setHasPin(true);
            if (res.lockedChats) {
                setLockedList(res.lockedChats.map((e) => e.toLowerCase().trim()));
            }
            setModalMode("closed");
            setShowPersonalFolder(true);
            showAlert("PIN reset & Personal Chats unlocked!");
        } else {
            showAlert(res.error || "Invalid OTP");
        }
    }

    const displayedContacts = result.contacts.filter((c) => {
        const clean = c.email?.toLowerCase().trim();
        const isLocked = lockedList.includes(clean);
        return showPersonalFolder ? isLocked : !isLocked;
    });

    const hasPersonalUnread = lockedList.some((email) => unreadDots[email]);

    return (
        <div className="render-chat">
            <div className="th-chat-top">
                <div className="th-my-profile">
                    <div className="th-my-dp">{getInitials(myName, myEmail)}</div>
                    <div className="th-user-info">
                        <span className="th-my-username">{myName || "User"}</span>
                        <span className="th-my-email">{myEmail}</span>
                    </div>
                </div>

                <button
                    type="button"
                    className="th-add-btn"
                    onClick={() => onOpenAddModal?.()}
                >
                    + Add
                </button>
            </div>

            <div className="th-personal-banner" onClick={handlePersonalBannerClick}>
                <div className="th-personal-left">
                    {showPersonalFolder ? <ArrowLeft size={16} /> : <Lock size={16} />}
                    <span>{showPersonalFolder ? "All Chats" : "Personal Chats"}</span>
                </div>
                {!showPersonalFolder && hasPersonalUnread && (
                    <span className="th-new-msg-dot" title="New Personal Message" />
                )}
            </div>

            <div className="Chat-container">
                {loading ? (
                    <div className="th-empty-state">Loading chats...</div>
                ) : !result.success ? (
                    <div className="th-empty-state">{result.error}</div>
                ) : displayedContacts.length === 0 ? (
                    <div className="th-empty-state">
                        {showPersonalFolder ? "No personal chats locked" : "No chats yet"}
                    </div>
                ) : (
                    displayedContacts.map((contact, index) => {
                        const cleanEmail = contact.email?.toLowerCase().trim();
                        const displayName = contact.name || contact.email;
                        const isSelected = activeEmail === contact.email;
                        const hasNewMessage = !!unreadDots[cleanEmail];
                        const isLocked = lockedList.includes(cleanEmail);

                        return (
                            <div
                                key={contact.email || index}
                                className={`th-contact-card ${isSelected ? "active" : ""}`}
                                onClick={() => {
                                    setActiveEmail(contact.email);
                                    setUnreadDots((prev) => ({ ...prev, [cleanEmail]: false }));
                                    onSelectContact?.(contact);
                                }}
                            >
                                <div className="th-contact-dp">
                                    {getInitials(contact.name, contact.email)}
                                </div>

                                <div className="th-contact-info">
                                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                        <span className="th-contact-name">{displayName}</span>
                                        {contact.isSaved === false && (
                                            <span className="th-new-badge">New</span>
                                        )}
                                    </div>

                                    <span
                                        className="th-contact-email"
                                        style={
                                            hasNewMessage
                                                ? { fontWeight: 700, color: "#18181b" }
                                                : undefined
                                        }
                                    >
                                        {contact.lastMessage || contact.email}
                                    </span>
                                </div>

                                <div className="th-contact-actions">
                                    {hasNewMessage && <span className="th-new-msg-dot" />}
                                    <button
                                        type="button"
                                        className="th-lock-icon-btn"
                                        title={isLocked ? "Unlock Chat" : "Move to Personal Chats"}
                                        onClick={(e) => handleToggleLock(e, contact.email, !isLocked)}
                                    >
                                        {isLocked ? <Unlock size={16} /> : <Lock size={16} />}
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {modalMode !== "closed" && (
                <div className="th-pin-overlay" onClick={() => setModalMode("closed")}>
                    {modalMode === "otp" ? (
                        <form
                            onSubmit={handleOtpResetSubmit}
                            className="th-pin-modal"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="th-pin-header">
                                <Mail size={20} />
                                <h4 style={{ margin: 0 }}>Reset Personal PIN</h4>
                            </div>

                            <p className="th-pin-subtitle">
                                Enter the 6-digit OTP sent to {myEmail} &amp; set a new PIN
                            </p>

                            <input
                                type="text"
                                maxLength={6}
                                className="th-otp-input"
                                placeholder="6-Digit OTP"
                                value={otpInput}
                                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                                autoFocus
                            />

                            <div className="th-pin-boxes">
                                {pinDigits.map((digit, idx) => (
                                    <input
                                        key={idx}
                                        ref={(el) => (inputRefs.current[idx] = el)}
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                                        onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                                    />
                                ))}
                            </div>

                            <div className="th-pin-actions">
                                <button type="button" onClick={() => setModalMode("closed")}>
                                    Cancel
                                </button>
                                <button type="submit" disabled={busy}>
                                    {busy ? "Verifying..." : "Reset PIN"}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form
                            onSubmit={handlePinFormSubmit}
                            className="th-pin-modal"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="th-pin-header">
                                {modalMode === "create" ? (
                                    <ShieldCheck size={20} />
                                ) : (
                                    <KeyRound size={20} />
                                )}
                                <h4 style={{ margin: 0 }}>
                                    {modalMode === "create"
                                        ? "Create Personal PIN"
                                        : "Enter Personal PIN"}
                                </h4>
                            </div>

                            <p className="th-pin-subtitle">
                                {modalMode === "create"
                                    ? "Set a 4-digit PIN to protect your private chats"
                                    : "Enter your 4-digit PIN to view locked chats"}
                            </p>

                            <div className="th-pin-boxes">
                                {pinDigits.map((digit, idx) => (
                                    <input
                                        key={idx}
                                        ref={(el) => (inputRefs.current[idx] = el)}
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                                        onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                                    />
                                ))}
                            </div>

                            {modalMode === "unlock" && (
                                <button
                                    type="button"
                                    className="th-forgot-pin-btn"
                                    onClick={handleForgotPinClick}
                                    disabled={busy}
                                >
                                    {busy ? "Sending OTP..." : "Forgot PIN? Reset via Email OTP"}
                                </button>
                            )}

                            <div className="th-pin-actions">
                                <button type="button" onClick={() => setModalMode("closed")}>
                                    Cancel
                                </button>
                                <button type="submit" disabled={busy}>
                                    {modalMode === "create" ? "Save PIN" : "Unlock"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
}
