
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
    Layers,
    Paperclip,
    ArrowUp,
    Code2,
    PenLine,
    Lightbulb,
    BookOpen,
    Plus,
} from "lucide-react";

import { showAlert } from "@/lib/alert";
import { Check } from "../Auth/actions/CheckUser";
import "@/styles/TellHubAI.css";

const menuItems = [
    { name: "Home", icon: House, path: "/" },
    { name: "Ask AI", icon: Sparkles, path: "/AskAI" },
    { name: "Calls", icon: Phone, path: "/Calls" },
    { name: "Groups", icon: Users, path: "/Groups" },
    { name: "Settings", icon: Settings, path: "/Settings" },
    { name: "Privacy Policy", icon: ShieldCheck, path: "/PrivacyPolicy" },
];

const suggestions = [
    {
        icon: PenLine,
        title: "Write something",
        description: "Create content, emails and ideas.",
        prompt: "Help me write something creative.",
    },
    {
        icon: Code2,
        title: "Code assistant",
        description: "Understand code and solve errors.",
        prompt: "Help me understand and improve my code.",
    },
    {
        icon: Lightbulb,
        title: "Brainstorm ideas",
        description: "Explore fresh ideas and possibilities.",
        prompt: "Help me brainstorm some creative ideas.",
    },
    {
        icon: BookOpen,
        title: "Learn something",
        description: "Explore topics and understand concepts.",
        prompt: "Explain an interesting topic step by step.",
    },
];

export default function AskAIPage() {
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [collapsed, setCollapsed] = useState(false);
    const [prompt, setPrompt] = useState("");

    useEffect(() => {
        async function verifySession() {
            const email = localStorage.getItem("tellhub_email");
            const key = localStorage.getItem("key");

            if (!email || !key) {
                router.push("/Auth");
                return;
            }

            const res = await Check({ email, key });

            if (res.success) {
                setLoading(false);
            } else {
                localStorage.removeItem("tellhub_email");
                localStorage.removeItem("key");
                showAlert(res.error);
                router.push("/Auth");
            }
        }

        verifySession();
    }, [router]);

    function handleSubmit(e) {
        e.preventDefault();

        if (!prompt.trim()) return;

        showAlert("AI API is not connected yet. Connect your AI backend to start.");
    }

    if (loading) {
        return (
            <div className="th-loader-screen">
                <div className="th-spinner" />
                <p>Loading TellHub...</p>
            </div>
        );
    }

    return (
        <div className={`tai-dashboard ${collapsed ? "tai-collapsed" : ""}`}>

            {/* SIDEBAR */}

            <aside className="tai-sidebar">

                <div className="tai-brand">
                    <div className="tai-brand-logo">T</div>
                    <span className="tai-brand-name">TellHub</span>

                    <button
                        className="tai-toggle"
                        onClick={() => setCollapsed((prev) => !prev)}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    >
                        {collapsed
                            ? <PanelLeft size={18} />
                            : <ChevronLeft size={18} />
                        }
                    </button>
                </div>

                <div className="tai-sidebar-divider" />

                <nav className="tai-navigation">

                    <span className="tai-section-label">WORKSPACE</span>

                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const active = item.name === "Ask AI";

                        return (
                            <button
                                key={item.name}
                                className={`tai-nav-item ${active ? "active" : ""}`}
                                onClick={() => {
                                    if (!active) router.push(item.path);
                                }}
                                title={collapsed ? item.name : undefined}
                            >
                                <Icon size={18} strokeWidth={1.8} />
                                <span className="tai-nav-label">{item.name}</span>
                            </button>
                        );
                    })}

                </nav>

                <div className="tai-sidebar-bottom">
                    <div className="tai-workspace-card">
                        <div className="tai-workspace-icon">
                            <Layers size={17} />
                        </div>

                        <div className="tai-workspace-text">
                            <strong>TellHub</strong>
                            <span>Workspace</span>
                        </div>
                    </div>
                </div>

            </aside>

            {/* MAIN AI AREA */}

            <main className="tai-main">

                {/* TOP HEADER */}

                <header className="tai-header">

                    <div className="tai-header-left">
                        <div className="tai-header-icon">
                            <Sparkles size={19} />
                        </div>

                        <div>
                            <h2>Ask AI</h2>
                            <p>Your intelligent assistant</p>
                        </div>
                    </div>

                    <div className="tai-header-right">
                        <div className="tai-model-label">
                            <span className="tai-status-dot" />
                            AI Workspace
                        </div>

                        <button
                            className="tai-new-chat"
                            onClick={() => setPrompt("")}
                            title="Clear prompt"
                        >
                            <Plus size={17} />
                            <span>New prompt</span>
                        </button>
                    </div>

                </header>

                {/* AI CONTENT */}

                <section className="tai-content">

                    <div className="tai-center">

                        <div className="tai-hero-icon">
                            <div className="tai-hero-glow" />
                            <Sparkles size={37} strokeWidth={1.5} />
                        </div>

                        <span className="tai-eyebrow">
                            YOUR AI ASSISTANT
                        </span>

                        <h1>
                            What can I help you
                            <span> with today?</span>
                        </h1>

                        <p className="tai-hero-description">
                            Ask questions, explore ideas, write content
                            or get help with your projects.
                        </p>

                        {/* SUGGESTIONS */}

                        <div className="tai-suggestions">

                            {suggestions.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <button
                                        className="tai-suggestion-card"
                                        key={item.title}
                                        onClick={() => setPrompt(item.prompt)}
                                    >
                                        <div className="tai-suggestion-icon">
                                            <Icon size={19} strokeWidth={1.8} />
                                        </div>

                                        <div className="tai-suggestion-text">
                                            <strong>{item.title}</strong>
                                            <span>{item.description}</span>
                                        </div>
                                    </button>
                                );
                            })}

                        </div>

                        {/* PROMPT BOX */}

                        <form className="tai-prompt-box" onSubmit={handleSubmit}>

                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="Ask TellHub AI anything..."
                                rows={2}
                                aria-label="Ask TellHub AI"
                            />

                            <div className="tai-prompt-bottom">

                                <div className="tai-prompt-hint">
                                    <Sparkles size={14} />
                                    <span>Powered by TellHub AI</span>
                                </div>

                                <button
                                    type="submit"
                                    className="tai-send-button"
                                    disabled={!prompt.trim()}
                                    aria-label="Send prompt"
                                >
                                    <ArrowUp size={19} />
                                </button>

                            </div>

                        </form>

                        <p className="tai-disclaimer">
                            AI can make mistakes. Verify important information.
                        </p>

                    </div>

                </section>

                <footer className="tai-footer">
                    <span>TellHub AI Workspace</span>
                    <span>Private & Secure</span>
                </footer>

            </main>

        </div>
    );
}
