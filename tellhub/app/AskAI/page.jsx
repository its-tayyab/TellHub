"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
    House,
    Sparkles,
    Phone,
    Users,
    Settings,
    ShieldCheck,
    ChevronLeft,
    PanelLeft,
    ArrowUp,
    Plus,
    Copy,
    Check as CheckIcon,
    Volume2,
    VolumeX,
    Mic,
    MicOff,
    Paperclip,
    Image as ImageIcon,
    Pencil,
    Trash2,
    X,
    History,
    MessageSquare,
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

const STORAGE_KEY = "tellhub_ai_history_v1";

function newChat() {
    return {
        id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
        title: "New Chat",
        messages: [],
    };
}

function CodeBlock({ inline, className, children, ...props }) {
    const [copied, setCopied] = useState(false);
    const match = /language-(\w+)/.exec(className || "");
    const codeText = String(children).replace(/\n$/, "");

    if (inline) return <code className="tai-inline-code" {...props}>{children}</code>;

    function copyCode() {
        navigator.clipboard.writeText(codeText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    return (
        <div className="tai-code-card">
            <div className="tai-code-header">
                <span>{match ? match[1] : "code"}</span>
                <button type="button" onClick={copyCode} className="tai-copy-btn">
                    {copied ? <CheckIcon size={14} /> : <Copy size={14} />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                </button>
            </div>
            <pre className="tai-code-body"><code {...props}>{codeText}</code></pre>
        </div>
    );
}

export default function AskAIPage() {
   useEffect(() => {
     showAlert('Here you can chat with Agent Ai')
   }, [])

    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [collapsed, setCollapsed] = useState(false);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [soundOn, setSoundOn] = useState(true);
    const [chats, setChats] = useState([]);
    const [activeId, setActiveId] = useState("");
    const [prompt, setPrompt] = useState("");
    const [attachments, setAttachments] = useState([]);
    const [sending, setSending] = useState(false);
    const [editIdx, setEditIdx] = useState(null);
    const [editText, setEditText] = useState("");
    const [listening, setListening] = useState(false);

    const listRef = useRef(null);
    const audioRef = useRef(null);
    const imgRef = useRef(null);
    const fileRef = useRef(null);
    const recRef = useRef(null);

    const currentChat = useMemo(
        () => chats.find((c) => c.id === activeId) || chats[0] || null,
        [chats, activeId]
    );
    const messages = currentChat?.messages || [];

    function playRingtone() {
        if (!soundOn || !audioRef.current) return;
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => { });
    }

    useEffect(() => {
        audioRef.current = new Audio("/ringtone.wav");
        audioRef.current.preload = "auto";
        audioRef.current.volume = 0.6;

        async function init() {
            const email = localStorage.getItem("tellhub_email");
            const key = localStorage.getItem("tellhub_key");
            if (!email || !key) return router.push("/Auth");

            const res = await Check({ email, key });
            if (!res.success) {
                localStorage.removeItem("tellhub_email");
                localStorage.removeItem("tellhub_key");
                localStorage.removeItem("tellhub_name");
                showAlert(res.error);
                return router.push("/Auth");
            }
            if (res.user?.username) localStorage.setItem("tellhub_name", res.user.username);

            try {
                const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
                if (saved.length) {
                    setChats(saved);
                    setActiveId(saved[0].id);
                } else {
                    const first = newChat();
                    setChats([first]);
                    setActiveId(first.id);
                }
            } catch {
                const first = newChat();
                setChats([first]);
                setActiveId(first.id);
            }
            setLoading(false);
        }
        init();
    }, [router]);

    useEffect(() => {
        if (!chats.length) return;
        const clean = chats.slice(0, 25).map((c) => ({
            ...c,
            messages: c.messages.map((m) => ({
                ...m,
                attachments: (m.attachments || []).filter((a) => a.type === "file"),
            })),
        }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    }, [chats]);

    function saveMessages(chatId, nextMsgs) {
        setChats((prev) =>
            prev.map((c) => {
                if (c.id !== chatId) return c;
                const firstUser = nextMsgs.find((m) => m.role === "user");
                return {
                    ...c,
                    title: (firstUser?.content || firstUser?.attachments?.[0]?.name || "New Chat").slice(0, 32),
                    messages: nextMsgs,
                };
            })
        );
    }

    function handleNewChat() {
        const fresh = newChat();
        setChats((prev) => [fresh, ...prev]);
        setActiveId(fresh.id);
        setPrompt("");
        setAttachments([]);
        setEditIdx(null);
        setHistoryOpen(false);
    }

    function deleteChat(id, e) {
        e.stopPropagation();
        setChats((prev) => {
            const rest = prev.filter((c) => c.id !== id);
            if (!rest.length) {
                const fresh = newChat();
                setActiveId(fresh.id);
                return [fresh];
            }
            if (activeId === id) setActiveId(rest[0].id);
            return rest;
        });
    }

    async function onPickImages(e) {
        for (const file of Array.from(e.target.files || [])) {
            if (!file.type.startsWith("image/")) continue;
            const dataUrl = await new Promise((r) => {
                const rd = new FileReader();
                rd.onload = () => r(rd.result);
                rd.readAsDataURL(file);
            });
            setAttachments((p) => [...p, { id: file.name + Math.random(), type: "image", name: file.name, dataUrl }]);
        }
        e.target.value = "";
    }

    async function onPickFiles(e) {
        for (const file of Array.from(e.target.files || [])) {
            const textContent = (await file.text()).slice(0, 12000);
            setAttachments((p) => [...p, { id: file.name + Math.random(), type: "file", name: file.name, textContent }]);
        }
        e.target.value = "";
    }

    function toggleMic() {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) return showAlert("Browser mein mic support nahi hai");
        if (listening) {
            recRef.current?.stop();
            setListening(false);
            return;
        }
        const rec = new SR();
        rec.lang = "ur-PK";
        rec.interimResults = true;
        rec.onresult = (ev) => {
            setPrompt(Array.from(ev.results).map((r) => r[0].transcript).join(""));
        };
        rec.onend = () => setListening(false);
        recRef.current = rec;
        setListening(true);
        rec.start();
    }

    async function askAI(chatId, convo) {
        setSending(true);
        requestAnimationFrame(() => {
            if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
        });

        try {
            const res = await fetch("/api/AskAI", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: convo,
                    name: localStorage.getItem("tellhub_name") || "User",
                    email: localStorage.getItem("tellhub_email"),
                    key: localStorage.getItem("tellhub_key"),
                }),
            });
            const data = await res.json();
            if (data.success) {
                saveMessages(chatId, [...convo, { role: "assistant", content: data.reply }]);
                playRingtone();
            } else {
                showAlert(data.error || "Error");
            }
        } catch {
            showAlert("Network error");
        } finally {
            setSending(false);
        }
    }

    async function handleSend(e) {
        e.preventDefault();
        if ((!prompt.trim() && !attachments.length) || sending || !currentChat) return;
        const next = [...messages, { role: "user", content: prompt.trim(), attachments }];
        saveMessages(currentChat.id, next);
        playRingtone();
        setPrompt("");
        setAttachments([]);
        await askAI(currentChat.id, next);
    }

    async function saveEdit(idx) {
        if (!editText.trim() || sending || !currentChat) return;
        const next = [...messages.slice(0, idx), { ...messages[idx], content: editText.trim(), edited: true }];
        setEditIdx(null);
        setEditText("");
        saveMessages(currentChat.id, next);
        playRingtone();
        await askAI(currentChat.id, next);
    }

    if (loading) {
        return <div className="th-loader-screen"><div className="th-spinner" /><p>Loading TellHub...</p></div>;
    }

    return (
        <div className={`tai-dashboard ${collapsed ? "tai-collapsed" : ""}`}>
            <aside className="tai-sidebar">
                <div className="tai-brand">
                    <div className="tai-brand-logo">T</div>
                    {!collapsed && <span className="tai-brand-name">TellHub</span>}
                    <button type="button" className="tai-toggle" onClick={() => setCollapsed((p) => !p)}>
                        {collapsed ? <PanelLeft size={18} /> : <ChevronLeft size={18} />}
                    </button>
                </div>
                <nav className="tai-navigation">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const active = item.name === "Ask AI";
                        return (
                            <button
                                key={item.name}
                                type="button"
                                className={`tai-nav-item ${active ? "active" : ""}`}
                                onClick={() => !active && router.push(item.path)}
                            >
                                <Icon size={18} />
                                {!collapsed && <span>{item.name}</span>}
                            </button>
                        );
                    })}
                </nav>
            </aside>

            <main className="tai-main">
                <header className="tai-header">
                    <div className="tai-header-left">
                        <div className="tai-header-badge"><Sparkles size={16} /></div>
                        <div>
                            <h2>TellHub AI</h2>
                            <span className="tai-online-sub">Online</span>
                        </div>
                    </div>
                    <div className="tai-header-actions">
                        <button type="button" className="tai-icon-btn" onClick={() => setHistoryOpen((p) => !p)} title="History">
                            <History size={16} />
                        </button>
                        <button type="button" className="tai-icon-btn" onClick={() => setSoundOn((p) => !p)} title="Sound">
                            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
                        </button>
                        <button type="button" className="tai-new-chat" onClick={handleNewChat}>
                            <Plus size={16} /><span>New Chat</span>
                        </button>
                    </div>
                </header>

                {historyOpen && (
                    <div className="tai-history-backdrop" onClick={() => setHistoryOpen(false)}>
                        <aside className="tai-history-drawer" onClick={(e) => e.stopPropagation()}>
                            <div className="tai-drawer-head">
                                <h3>Chat History</h3>
                                <button type="button" className="tai-icon-btn" onClick={() => setHistoryOpen(false)}>
                                    <X size={16} />
                                </button>
                            </div>
                            <div className="tai-history-list">
                                {chats.map((c) => (
                                    <div
                                        key={c.id}
                                        className={`tai-history-item ${c.id === currentChat?.id ? "active" : ""}`}
                                        onClick={() => { setActiveId(c.id); setEditIdx(null); setHistoryOpen(false); }}
                                    >
                                        <MessageSquare size={14} />
                                        <span className="tai-history-title">{c.title}</span>
                                        <button type="button" className="tai-history-del" onClick={(e) => deleteChat(c.id, e)}>
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </aside>
                    </div>
                )}

                <section className="tai-content">
                    {!messages.length ? (
                        <div className="tai-center">
                            <div className="tai-hero-badge"><Sparkles size={26} /></div>
                            <h1>What can I help you <span>with today?</span></h1>
                            <p className="tai-subtitle">Message likho, photo/file attach karo, ya mic use karo.</p>
                        </div>
                    ) : (
                        <div className="tai-messages-scroll" ref={listRef}>
                            <div className="tai-messages-inner">
                                {messages.map((m, idx) => (
                                    <div key={idx} className={`tai-msg ${m.role === "user" ? "user" : "ai"}`}>
                                        {m.role === "assistant" && <div className="tai-ai-avatar"><Sparkles size={15} /></div>}
                                        <div className="tai-msg-bubble">
                                            {m.role === "user" && editIdx === idx ? (
                                                <div className="tai-edit-box">
                                                    <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={2} />
                                                    <div className="tai-edit-actions">
                                                        <button type="button" onClick={() => setEditIdx(null)}>Cancel</button>
                                                        <button type="button" onClick={() => saveEdit(idx)}>Save</button>
                                                    </div>
                                                </div>
                                            ) : m.role === "assistant" ? (
                                                <div className="tai-markdown"><ReactMarkdown components={{ code: CodeBlock }}>{m.content}</ReactMarkdown></div>
                                            ) : (
                                                <>
                                                    {(m.attachments || []).map((a) =>
                                                        a.type === "image"
                                                            ? <img key={a.id} src={a.dataUrl} alt={a.name} className="tai-msg-img" />
                                                            : <span key={a.id} className="tai-file-chip">{a.name}</span>
                                                    )}
                                                    <div>{m.content}</div>
                                                </>
                                            )}
                                            {m.role === "user" && editIdx !== idx && (
                                                <div className="tai-msg-meta">
                                                    {m.edited && <span className="tai-edited-tag">Edited</span>}
                                                    <button
                                                        type="button"
                                                        className="tai-mini-btn tai-edit-hover-btn"
                                                        onClick={() => { setEditIdx(idx); setEditText(m.content || ""); }}
                                                    >
                                                        <Pencil size={12} /><span>Edit</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {sending && (
                                    <div className="tai-msg ai">
                                        <div className="tai-ai-avatar"><Sparkles size={15} /></div>
                                        <div className="tai-msg-bubble typing"><span className="tai-dot" /><span className="tai-dot" /><span className="tai-dot" /></div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="tai-bottom-wrap">
                        {!!attachments.length && (
                            <div className="tai-pending-attachments">
                                {attachments.map((a) => (
                                    <div key={a.id} className="tai-pending-chip">
                                        {a.type === "image" ? <img src={a.dataUrl} alt={a.name} /> : <span>{a.name}</span>}
                                        <button type="button" onClick={() => setAttachments((p) => p.filter((x) => x.id !== a.id))}><X size={13} /></button>
                                    </div>
                                ))}
                            </div>
                        )}
                        <form className="tai-prompt-box" onSubmit={handleSend}>
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleSend(e))}
                                placeholder="Message TellHub AI..."
                                rows={2}
                            />
                            <div className="tai-prompt-bottom">
                                <div className="tai-composer-tools">
                                    <input ref={imgRef} type="file" accept="image/*" multiple hidden onChange={onPickImages} />
                                    <input ref={fileRef} type="file" accept=".txt,.md,.json,.js,.jsx,.ts,.tsx,.css,.html,.py" multiple hidden onChange={onPickFiles} />
                                    <button type="button" className="tai-tool-btn" onClick={() => imgRef.current?.click()}><ImageIcon size={16} /></button>
                                    <button type="button" className="tai-tool-btn" onClick={() => fileRef.current?.click()}><Paperclip size={16} /></button>
                                    <button type="button" className={`tai-tool-btn ${listening ? "recording" : ""}`} onClick={toggleMic}>
                                        {listening ? <MicOff size={16} /> : <Mic size={16} />}
                                    </button>
                                </div>
                                <button type="submit" className="tai-send-button" disabled={(!prompt.trim() && !attachments.length) || sending}>
                                    <ArrowUp size={18} />
                                </button>
                            </div>
                        </form>
                    </div>
                </section>
            </main>
        </div>
    );
}
