"use client";

import { useEffect, useState } from "react";
import {
    Phone,
    PhoneIncoming,
    PhoneOutgoing,
    Search,
    Video,
    Clock,
} from "lucide-react";
import SlidBar from "@/Components/SlidBar";
import { RenderUserCalls } from "@/actions/CallRender";
import "@/styles/AddContact.css";


export default function CallsPage() {
    const [session, setSession] = useState({
        key: "",
        email: "",
        name: "",
        loaded: false,
    });
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [activeTab, setActiveTab] = useState("Calls");
    const [callsList, setCallsList] = useState([]);
    const [loadingCalls, setLoadingCalls] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        const key = localStorage.getItem("tellhub_key")?.trim() || "";
        const email = localStorage.getItem("tellhub_email")?.trim() || "";
        const name = localStorage.getItem("tellhub_name")?.trim() || "";

        setSession({ key, email, name, loaded: true });

        if (email && key) {
            fetchCalls(email, key);
        } else {
            setLoadingCalls(false);
        }
    }, []);

    async function fetchCalls(email, key) {
        setLoadingCalls(true);
        const res = await RenderUserCalls(email, key);
        if (res?.success) {
            const raw = res.Calls || res.calls || [];
            setCallsList([...raw].reverse());
        }
        setLoadingCalls(false);
    }

    function formatCallDate(rawDate) {
        if (!rawDate) return "";
        const d = new Date(rawDate);
        if (isNaN(d.getTime())) return String(rawDate);
        return d.toLocaleString("en-PK", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    const filteredCalls = callsList.filter((call) => {
        const isOutgoing =
            call.callerEmail?.toLowerCase().trim() ===
            session.email?.toLowerCase().trim();

        const targetName = isOutgoing ? call.receiver : call.callerName;
        const targetEmail = isOutgoing ? call.receiverEmail : call.callerEmail;
        const q = searchQuery.toLowerCase();

        return (
            targetName?.toLowerCase().includes(q) ||
            targetEmail?.toLowerCase().includes(q)
        );
    });

    if (!session.loaded) {
        return (
            <div className="th-loader-screen">
                <div className="th-spinner" />
                <p>Loading TellHub</p>
            </div>
        );
    }

    return (
        <div className={`th-calls-dashboard ${isCollapsed ? "is-collapsed" : ""}`}>
            <SlidBar
                isCollapsed={isCollapsed}
                setIsCollapsed={setIsCollapsed}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
            />

            {/* Main Area: Only Horizontal justify-content: center */}
            <main className="th-calls-center-stage">
                <div className="th-calls-center-box">
                    <div className="th-calls-header">
                        <div className="th-calls-header-title">
                            <div className="th-calls-badge-icon">
                                <Phone size={18} />
                            </div>
                            <div>
                                <h2 className="th-calls-title">Call History</h2>
                                <p className="th-calls-subtitle">
                                    Recent incoming & outgoing calls
                                </p>
                            </div>
                        </div>
                        <span className="th-calls-count">{callsList.length} Calls</span>
                    </div>

                    <div className="th-calls-search">
                        <Search size={16} color="#71717a" />
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="th-call-list">
                        {loadingCalls ? (
                            <div className="th-empty-state">Loading calls...</div>
                        ) : filteredCalls.length === 0 ? (
                            <div className="th-empty-state">No calls found.</div>
                        ) : (
                            filteredCalls.map((call, index) => {
                                const isOutgoing =
                                    call.callerEmail?.toLowerCase().trim() ===
                                    session.email?.toLowerCase().trim();

                                const displayName = isOutgoing
                                    ? call.receiver || call.receiverEmail || "Unknown"
                                    : call.callerName || call.callerEmail || "Unknown";

                                const displayEmail = isOutgoing
                                    ? call.receiverEmail
                                    : call.callerEmail;

                                return (
                                    <div key={index} className="th-call-item">
                                        <div className="th-call-item-left">
                                            <div className="th-call-avatar">
                                                {displayName.charAt(0).toUpperCase()}
                                            </div>

                                            <div className="th-call-meta">
                                                <div className="th-call-name-row">
                                                    <span className="th-call-name">
                                                        {displayName}
                                                    </span>
                                                    {displayEmail && (
                                                        <span className="th-call-email">
                                                            ({displayEmail})
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="th-call-details-row">
                                                    <span
                                                        className={`th-call-status ${isOutgoing ? "outgoing" : "incoming"
                                                            }`}
                                                    >
                                                        {isOutgoing ? (
                                                            <PhoneOutgoing size={14} />
                                                        ) : (
                                                            <PhoneIncoming size={14} />
                                                        )}
                                                        {isOutgoing ? "Outgoing" : "Incoming"}
                                                    </span>

                                                    <span>•</span>
                                                    <span>{formatCallDate(call.Date)}</span>

                                                    {call.duration && (
                                                        <>
                                                            <span>•</span>
                                                            <span className="th-call-duration">
                                                                <Clock size={12} /> {call.duration}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="th-call-actions-mini">
                                            <button
                                                type="button"
                                                className="th-mini-dial-btn"
                                                title="Voice Call"
                                            >
                                                <Phone size={15} />
                                            </button>
                                            
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
