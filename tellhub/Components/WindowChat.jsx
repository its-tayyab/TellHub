"use client";

import { useEffect, useState } from "react";
import { MessageSquare, UserPlus, Sparkles, Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import ChatHeader from "./ChatHeader";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";
import { showAlert } from "@/lib/alert";
import { SendNewMessage } from "@/actions/SendNewMessage";
import { getOldMessages } from "@/actions/GetMessages";
import { CheckUserIsMy } from "@/actions/CheckUserIsMy";
import SimpleVoiceCall from "@/Components/SimpleVoiceCall";
import {
    connectSocket,
    disconnectSocket,
    SendSocketMessage,
    subscribeToMessages,
    subscribeToOnlineStatus,
    playRingtone,
} from "@/lib/socket";

export default function WindowChat({
    setCurrentWindow,
    currentWindow,
    myEmail,
    myName,
    sessionKey,
    onOpenAddModal,
    onMessageSent,
}) {
    const [messages, setMessages] = useState([]);
    const [callTo, setCallTo] = useState(null);
    const [loadingMsgs, setLoadingMsgs] = useState(false);
    const [isChaterOnline, setIsChaterOnline] = useState(false);

    // 1. Socket Connection
    useEffect(() => {
        connectSocket(myEmail, sessionKey);
        return () => {
            disconnectSocket();
        };
    }, [myEmail, sessionKey]);

    // 2. Real-time Message, Browser Notification & Live Online Status
    useEffect(() => {
        const chaterEmail =
            typeof currentWindow === "object"
                ? currentWindow?.chaterEmail?.toLowerCase().trim()
                : null;

        subscribeToMessages(
            (incomingMsg) => {
                if (chaterEmail && incomingMsg.senderEmail === chaterEmail) {
                    setMessages((prev) => [...prev, incomingMsg]);
                }
            },
            chaterEmail,
            (clickedMsg) => {
                setCurrentWindow({
                    chaterName: clickedMsg.senderName || clickedMsg.senderEmail,
                    chaterEmail: clickedMsg.senderEmail,
                });
            }
        );

        if (chaterEmail) {
            subscribeToOnlineStatus(chaterEmail, (status) => {
                setIsChaterOnline(status);
            });
        } else {
            setIsChaterOnline(false);
        }
    }, [currentWindow, setCurrentWindow]);

    // 3. Chat open hone par Contact Check aur Old Messages Load karna
    useEffect(() => {
        if (!currentWindow || typeof currentWindow !== "object" || !currentWindow.chaterEmail) {
            return;
        }

        const otherEmail = currentWindow.chaterEmail;

        async function initChat() {
            setLoadingMsgs(true);
            setMessages([]);

            const contactCheck = await CheckUserIsMy({
                myEmail,
                otherEmail,
            });

            if (contactCheck.success) {
                showAlert(contactCheck.message);
            }

            const res = await getOldMessages({
                myEmail,
                chaterEmail: otherEmail,
                sessionKey,
            });

            if (res.success) {
                setMessages(res.messages);
            } else {
                showAlert(res.error || "Could not load messages");
            }

            setLoadingMsgs(false);
        }

        initChat();
    }, [currentWindow, myEmail, sessionKey]);

    // 4. Message Send (DB Save -> Ringtone -> Socket Emit -> Sidebar Update)
    async function handleSend(cleanText) {
        if (!cleanText || typeof currentWindow !== "object") return;

        const msgObj = {
            senderEmail: myEmail.trim().toLowerCase(),
            receiverEmail: currentWindow.chaterEmail.trim().toLowerCase(),
            text: cleanText,
            senderName: myName,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        const sendData = await SendNewMessage(msgObj);

        if (sendData.success) {
            setMessages((prev) => [...prev, msgObj]);
            playRingtone();
            SendSocketMessage(msgObj);
            onMessageSent?.(msgObj);
        } else {
            showAlert(sendData.error || "Message Cannot be Send");
        }
    }

    if (!currentWindow || currentWindow === "menu") {
        return (
            <div className="window-chat">
                <div className="th-menu-box">
                    <div className="th-menu-logo">
                        <MessageSquare size={30} />
                    </div>
                    <h2>Welcome to TellHub, {myName || "User"}</h2>
                    <p>Select a contact from the left panel to start a private conversation.</p>
                    <div className="th-menu-grid">
                        <button
                            type="button"
                            className="th-menu-card"
                            onClick={() => onOpenAddModal?.()}
                        >
                            <div className="th-menu-icon"><UserPlus size={20} /></div>
                            <div><h4>Add Contact</h4><span>Connect via email</span></div>
                        </button>
                        <Link href="/AskAI" className="th-menu-card">
                            <div className="th-menu-icon"><Sparkles size={20} /></div>
                            <div><h4>Ask AI</h4><span>Chat with TellHub AI</span></div>
                        </Link>
                        <Link href="/Settings" className="th-menu-card">
                            <div className="th-menu-icon"><Settings size={20} /></div>
                            <div><h4>Settings</h4><span>Manage your profile</span></div>
                        </Link>
                    </div>
                    <div className="th-menu-footer">
                        <ShieldCheck size={15} />
                        <span>End-to-end private messaging</span>
                    </div>
                </div>
                <SimpleVoiceCall
                    myEmail={myEmail}
                    myName={myName}
                    callTo={callTo}
                    onClose={() => setCallTo(null)}
                />
            </div>
        );
    }

    return (
        <div className="window-chat">
            <ChatHeader
                chaterName={currentWindow.chaterName}
                chaterEmail={currentWindow.chaterEmail}
                isOnline={isChaterOnline}
                onBack={() => setCurrentWindow("menu")}
                onClearChat={() => setMessages([])}
                onCall={() => setCallTo({ email: currentWindow.chaterEmail, name: currentWindow.chaterName })}

            />

            {loadingMsgs ? (
                <div style={{ margin: "auto", color: "#71717a", fontSize: 14 }}>
                    Loading messages...
                </div>
            ) : (
                <ChatMessages messages={messages} myEmail={myEmail} />
            )}

            <ChatInput onSend={handleSend} />
            <SimpleVoiceCall
                myEmail={myEmail}
                myName={myName}
                callTo={callTo}
                onClose={() => setCallTo(null)}
            />

        </div>
    );
}
