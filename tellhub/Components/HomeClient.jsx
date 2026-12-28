"use client";

import { useEffect, useState } from "react";
import SlidBar from "@/Components/SlidBar";
import ChatRender from "@/Components/ChatRender";
import WindowChat from "@/Components/WindowChat";
import AddContact from "@/Components/AddContact";

export default function HomeClient() {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [activeTab, setActiveTab] = useState("Home");
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [newContact, setNewContact] = useState(null);
    const [currentWindow, setCurrentWindow] = useState("menu");
    const [lastSentMsg, setLastSentMsg] = useState(null);
    const [session, setSession] = useState({
        key: "",
        email: "",
        name: "",
        loaded: false,
    });

    useEffect(() => {
        const key = localStorage.getItem("tellhub_key")?.trim() || "";
        const email = localStorage.getItem("tellhub_email")?.trim() || "";
        const name = localStorage.getItem("tellhub_name")?.trim() || "";

        setSession({ key, email, name, loaded: true });
    }, []);

    if (!session.loaded) {
        return (
            <div className="th-loader-screen">
                <div className="th-spinner" />
                <p>Loading TellHub</p>
            </div>
        );
    }

    return (
        <div className={`th-dashboard ${isCollapsed ? "is-collapsed" : ""}`}>
            <SlidBar
                isCollapsed={isCollapsed}
                setIsCollapsed={setIsCollapsed}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                onTabChange={() => {
                    setCurrentWindow("menu");
                }}
            />

            <ChatRender
                myEmail={session.email}
                myName={session.name}
                sessionKey={session.key}
                currentWindow={currentWindow}
                lastSentMsg={lastSentMsg}
                onSelectContact={(contact) => {
                    setCurrentWindow({
                        chaterEmail: contact.email,
                        chaterName: contact.name,
                        chaterKey: contact.key || "",
                    });
                }}
                onOpenAddModal={() => setIsAddOpen(true)}
                newContact={newContact}
            />

            <WindowChat
                setCurrentWindow={setCurrentWindow}
                currentWindow={currentWindow}
                myEmail={session.email}
                myName={session.name}
                sessionKey={session.key}
                onOpenAddModal={() => setIsAddOpen(true)}
                onMessageSent={(msgObj) => setLastSentMsg(msgObj)}
            />

            <AddContact
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                myEmail={session.email}
                sessionKey={session.key}
                onContactAdded={(contact) => setNewContact(contact)}
            />
        </div>
    );
}
