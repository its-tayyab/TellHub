"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    House,
    Sparkles,
    Phone,
    Users,
    Settings,
    ShieldCheck,
    ChevronLeft,
    PanelLeft,
    Lock,
    Eye,
    Database,
    UserCheck,
} from "lucide-react";

import { showAlert } from "@/lib/alert";
import { Check } from "../Auth/actions/CheckUser";
import "@/styles/TellHubPrivacy.css";

const menuItems = [
    { name: "Home", icon: House, path: "/" },
    { name: "Ask AI", icon: Sparkles, path: "/AskAI" },
    { name: "Calls", icon: Phone, path: "/Calls" },
    { name: "Groups", icon: Users, path: "/Groups" },
    { name: "Settings", icon: Settings, path: "/Settings" },
    { name: "Privacy Policy", icon: ShieldCheck, path: "/PrivacyPolicy" },
];

const policySections = [
    {
        icon: Database,
        title: "1. Information We Collect",
        text: "When you create a TellHub account, we collect your name, email address, and encrypted password. We also store your messages, group chats, and session keys so you can access your conversations seamlessly across devices.",
    },
    {
        icon: Eye,
        title: "2. How We Use Your Information",
        text: "Your information is strictly used to authenticate your account via OTP, deliver real-time messages, manage group chats, and improve TellHub's communication experience. We never sell or rent your personal data to third parties.",
    },
    {
        icon: Lock,
        title: "3. Data Security & Authentication",
        text: "We protect your account using hashed passwords, email OTP two-step verification, and unique session keys. Every login generates a fresh session key to prevent unauthorized access.",
    },
    {
        icon: UserCheck,
        title: "4. Your Privacy Controls",
        text: "You can update your profile details, manage active sessions, or request account deletion anytime from your Settings page. Logging out immediately clears your local session credentials.",
    },
];

export default function PrivacyPolicyPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [collapsed, setCollapsed] = useState(false);

    useEffect(() => {
        async function verifySession() {
            const email = localStorage.getItem("tellhub_email");
            const key = localStorage.getItem("tellhub_key");

            if (!email || !key) {
                router.push("/Auth");
                return;
            }

            const res = await Check({ email, key });

            if (res.success) {
                setLoading(false);
            } else {
                localStorage.removeItem("tellhub_email");
                localStorage.removeItem("tellhub_key");
                showAlert(res.error);
                router.push("/Auth");
            }
        }

        verifySession();
    }, [router]);

    if (loading) {
        return (
            <div className="th-loader-screen">
                <div className="th-spinner" />
                <p>Loading TellHub...</p>
            </div>
        );
    }

    return (
        <div className={`tpp-dashboard ${collapsed ? "tpp-collapsed" : ""}`}>
            {/* SIDEBAR */}
            <aside className="tpp-sidebar">
                <div className="tpp-brand">
                    <div className="tpp-brand-logo">T</div>
                    {!collapsed && <span className="tpp-brand-name">TellHub</span>}

                    <button
                        type="button"
                        className="tpp-toggle"
                        onClick={() => setCollapsed((prev) => !prev)}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    >
                        {collapsed ? <PanelLeft size={18} /> : <ChevronLeft size={18} />}
                    </button>
                </div>

                <nav className="tpp-navigation">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const active = item.name === "Privacy Policy";

                        return (
                            <button
                                key={item.name}
                                type="button"
                                className={`tpp-nav-item ${active ? "active" : ""}`}
                                onClick={() => {
                                    if (!active) router.push(item.path);
                                }}
                                title={collapsed ? item.name : undefined}
                            >
                                <Icon size={18} strokeWidth={1.8} />
                                {!collapsed && <span className="tpp-nav-label">{item.name}</span>}
                            </button>
                        );
                    })}
                </nav>
            </aside>

            {/* MAIN CONTENT */}
            <main className="tpp-main">
                {/* TOP HEADER */}
                <header className="tpp-header">
                    <div className="tpp-header-left">
                        <ShieldCheck size={19} className="tpp-accent-icon" />
                        <h2>Privacy Policy</h2>
                    </div>

                    <span className="tpp-updated-badge">Updated Dec 2026</span>
                </header>

                {/* SCROLLABLE POLICY CONTENT */}
                <section className="tpp-scroll-area">
                    <div className="tpp-container">
                        <div className="tpp-hero">
                            <div className="tpp-hero-icon">
                                <ShieldCheck size={26} strokeWidth={1.8} />
                            </div>
                            <h1>
                                Your Privacy on <span>TellHub</span>
                            </h1>
                            <p>
                                We believe private conversations should stay private. Here is how
                                TellHub collects, protects, and respects your personal data.
                            </p>
                        </div>

                        <div className="tpp-cards">
                            {policySections.map((section) => {
                                const Icon = section.icon;
                                return (
                                    <article key={section.title} className="tpp-card">
                                        <div className="tpp-card-head">
                                            <div className="tpp-card-icon">
                                                <Icon size={18} strokeWidth={1.8} />
                                            </div>
                                            <h3>{section.title}</h3>
                                        </div>
                                        <p>{section.text}</p>
                                    </article>
                                );
                            })}
                        </div>

                        <div className="tpp-contact-note">
                            <p>
                                Have questions about your data or privacy? Reach out to our
                                support team through the <strong>Settings</strong> page.
                            </p>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
