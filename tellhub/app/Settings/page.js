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
    User,
    Mail,
    Lock,
    LogOut,
    Trash2,
    Check as CheckIcon,
} from "lucide-react";

import { showAlert } from "@/lib/alert";
import { Check } from "../Auth/actions/CheckUser";
import {
    updateUsername,
    sendSecurityOTP,
    verifyAndChangeEmail,
    verifyAndDeleteAccount,
} from "./actions/SettingsActions";
import "@/styles/TellHubSettings.css";

const menuItems = [
    { name: "Home", icon: House, path: "/" },
    { name: "Ask AI", icon: Sparkles, path: "/AskAI" },
    { name: "Calls", icon: Phone, path: "/Calls" },
    { name: "Groups", icon: Users, path: "/Groups" },
    { name: "Settings", icon: Settings, path: "/Settings" },
    { name: "Privacy Policy", icon: ShieldCheck, path: "/PrivacyPolicy" },
];

export default function SettingsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [collapsed, setCollapsed] = useState(false);
    const [user, setUser] = useState(null);

    const [notifications, setNotifications] = useState(true);
    const [readReceipts, setReadReceipts] = useState(true);

    const [editingUsername, setEditingUsername] = useState(false);
    const [newUsername, setNewUsername] = useState("");
    const [savingUsername, setSavingUsername] = useState(false);

    const [editingEmail, setEditingEmail] = useState(false);
    const [newEmail, setNewEmail] = useState("");
    const [emailOtpSent, setEmailOtpSent] = useState(false);
    const [emailOtp, setEmailOtp] = useState("");
    const [processingEmail, setProcessingEmail] = useState(false);

    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [deleteOtpSent, setDeleteOtpSent] = useState(false);
    const [deleteOtp, setDeleteOtp] = useState("");
    const [processingDelete, setProcessingDelete] = useState(false);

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
                setUser(res.user);
                setNewUsername(res.user?.username || "");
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

    function handleLogout() {
        localStorage.removeItem("tellhub_email");
        localStorage.removeItem("tellhub_key");
        localStorage.removeItem("tellhub_name");
        showAlert("Logged out successfully");
        router.push("/Auth");
    }

    async function handleSaveUsername(e) {
        e.preventDefault();
        setSavingUsername(true);

        const email = localStorage.getItem("tellhub_email");
        const key = localStorage.getItem("tellhub_key");

        const res = await updateUsername({ email, key, newUsername });
        setSavingUsername(false);

        if (res.success) {
            setUser((prev) => ({ ...prev, username: res.username }));
            localStorage.setItem("tellhub_name", res.username);
            setEditingUsername(false);
            showAlert("Username updated successfully");
        } else {
            showAlert(res.error);
        }
    }

    async function handleSendEmailOtp(e) {
        e.preventDefault();
        setProcessingEmail(true);

        const currentEmail = localStorage.getItem("tellhub_email");
        const key = localStorage.getItem("tellhub_key");

        const res = await sendSecurityOTP({
            currentEmail,
            key,
            targetEmail: newEmail,
            purpose: "change_email",
        });

        setProcessingEmail(false);

        if (res.success) {
            setEmailOtpSent(true);
            showAlert(res.message);
        } else {
            showAlert(res.error);
        }
    }

    async function handleVerifyEmailOtp(e) {
        e.preventDefault();
        setProcessingEmail(true);

        const currentEmail = localStorage.getItem("tellhub_email");
        const key = localStorage.getItem("tellhub_key");

        const res = await verifyAndChangeEmail({
            currentEmail,
            key,
            newEmail,
            otp: emailOtp,
        });

        setProcessingEmail(false);

        if (res.success) {
            localStorage.setItem("tellhub_email", res.newEmail);
            setUser((prev) => ({ ...prev, email: res.newEmail }));
            setEditingEmail(false);
            setEmailOtpSent(false);
            setNewEmail("");
            setEmailOtp("");
            showAlert("Email updated successfully!");
        } else {
            showAlert(res.error);
        }
    }

    async function handleSendDeleteOtp() {
        setProcessingDelete(true);

        const currentEmail = localStorage.getItem("tellhub_email");
        const key = localStorage.getItem("tellhub_key");

        const res = await sendSecurityOTP({
            currentEmail,
            key,
            purpose: "delete_account",
        });

        setProcessingDelete(false);

        if (res.success) {
            setDeleteOtpSent(true);
            showAlert(res.message);
        } else {
            showAlert(res.error);
        }
    }

    async function handleConfirmDeleteAccount(e) {
        e.preventDefault();
        setProcessingDelete(true);

        const email = localStorage.getItem("tellhub_email");
        const key = localStorage.getItem("tellhub_key");

        const res = await verifyAndDeleteAccount({
            email,
            key,
            otp: deleteOtp,
        });

        setProcessingDelete(false);

        if (res.success) {
            localStorage.removeItem("tellhub_email");
            localStorage.removeItem("tellhub_key");
            localStorage.removeItem("tellhub_name");
            showAlert("Your account has been permanently deleted.");
            router.push("/Auth");
        } else {
            showAlert(res.error);
        }
    }

    const userInitial = user?.username
        ? user.username.trim().charAt(0).toUpperCase()
        : "T";

    if (loading) {
        return (
            <div className="th-loader-screen">
                <div className="th-spinner" />
                <p>Loading TellHub...</p>
            </div>
        );
    }

    return (
        <div className={`ts-dashboard ${collapsed ? "ts-collapsed" : ""}`}>
            <aside className="ts-sidebar">
                <div className="ts-brand">
                    <div className="ts-brand-logo">T</div>
                    {!collapsed && <span className="ts-brand-name">TellHub</span>}

                    <button
                        type="button"
                        className="ts-toggle"
                        onClick={() => setCollapsed((prev) => !prev)}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    >
                        {collapsed ? <PanelLeft size={18} /> : <ChevronLeft size={18} />}
                    </button>
                </div>

                <nav className="ts-navigation">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const active = item.name === "Settings";

                        return (
                            <button
                                key={item.name}
                                type="button"
                                className={`ts-nav-item ${active ? "active" : ""}`}
                                onClick={() => {
                                    if (!active) router.push(item.path);
                                }}
                                title={collapsed ? item.name : undefined}
                            >
                                <Icon size={18} strokeWidth={1.8} />
                                {!collapsed && <span className="ts-nav-label">{item.name}</span>}
                            </button>
                        );
                    })}
                </nav>
            </aside>

            <main className="ts-main">
                <header className="ts-header">
                    <div className="ts-header-left">
                        <Settings size={19} className="ts-accent-icon" />
                        <h2>Settings</h2>
                    </div>
                </header>

                <section className="ts-scroll-area">
                    <div className="ts-container">
                        <div className="ts-profile-card">
                            <div className="ts-avatar">{userInitial}</div>
                            <div className="ts-profile-info">
                                <h3>{user?.username || "TellHub User"}</h3>
                                <p>{user?.email || "user@tellhub.com"}</p>
                            </div>
                            <span className="ts-verified-badge">Verified</span>
                        </div>

                        <div className="ts-card">
                            <div className="ts-card-title">
                                <User size={16} className="ts-accent-icon" />
                                <h4>Account Information</h4>
                            </div>

                            <div className="ts-row">
                                <div>
                                    <strong>Username</strong>
                                    <span>{user?.username}</span>
                                </div>
                                {!editingUsername && (
                                    <button
                                        type="button"
                                        className="ts-action-btn"
                                        onClick={() => {
                                            setNewUsername(user?.username || "");
                                            setEditingUsername(true);
                                        }}
                                    >
                                        Change Username
                                    </button>
                                )}
                            </div>

                            {editingUsername && (
                                <form className="ts-inline-form" onSubmit={handleSaveUsername}>
                                    <div className="ts-form-stack">
                                        <input
                                            type="text"
                                            className="ts-input"
                                            value={newUsername}
                                            onChange={(e) => setNewUsername(e.target.value)}
                                            placeholder="Enter new username"
                                            required
                                        />
                                    </div>
                                    <div className="ts-form-actions">
                                        <button
                                            type="submit"
                                            className="ts-save-btn"
                                            disabled={savingUsername}
                                        >
                                            <CheckIcon size={15} />
                                            <span>{savingUsername ? "Saving..." : "Save"}</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="ts-cancel-btn"
                                            onClick={() => setEditingUsername(false)}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            )}

                            <div className="ts-divider" />

                            <div className="ts-row">
                                <div>
                                    <strong>Email Address</strong>
                                    <span>{user?.email}</span>
                                </div>
                                {!editingEmail && (
                                    <button
                                        type="button"
                                        className="ts-action-btn"
                                        onClick={() => {
                                            setEditingEmail(true);
                                            setEmailOtpSent(false);
                                            setNewEmail("");
                                            setEmailOtp("");
                                        }}
                                    >
                                        Change Email
                                    </button>
                                )}
                            </div>

                            {editingEmail && (
                                <form
                                    className="ts-inline-form"
                                    onSubmit={emailOtpSent ? handleVerifyEmailOtp : handleSendEmailOtp}
                                >
                                    {!emailOtpSent ? (
                                        <div className="ts-form-stack">
                                            <input
                                                type="email"
                                                className="ts-input"
                                                value={newEmail}
                                                onChange={(e) => setNewEmail(e.target.value)}
                                                placeholder="Enter new email address"
                                                required
                                            />
                                            <div className="ts-form-actions">
                                                <button
                                                    type="submit"
                                                    className="ts-save-btn"
                                                    disabled={processingEmail}
                                                >
                                                    <Mail size={15} />
                                                    <span>{processingEmail ? "Sending OTP..." : "Send OTP"}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className="ts-cancel-btn"
                                                    onClick={() => setEditingEmail(false)}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="ts-form-stack">
                                            <p className="ts-helper-text">
                                                Enter the 6-digit OTP sent to {newEmail}
                                            </p>
                                            <input
                                                type="text"
                                                maxLength={6}
                                                className="ts-input"
                                                value={emailOtp}
                                                onChange={(e) => setEmailOtp(e.target.value)}
                                                placeholder="Enter 6-digit OTP"
                                                required
                                            />
                                            <div className="ts-form-actions">
                                                <button
                                                    type="submit"
                                                    className="ts-save-btn"
                                                    disabled={processingEmail}
                                                >
                                                    <CheckIcon size={15} />
                                                    <span>
                                                        {processingEmail ? "Verifying..." : "Verify & Update"}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className="ts-cancel-btn"
                                                    onClick={() => {
                                                        setEditingEmail(false);
                                                        setEmailOtpSent(false);
                                                    }}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </form>
                            )}
                        </div>

                        <div className="ts-card">
                            <div className="ts-card-title">
                                <ShieldCheck size={16} className="ts-accent-icon" />
                                <h4>Preferences</h4>
                            </div>

                            <div className="ts-row">
                                <div>
                                    <strong>Message Notifications</strong>
                                    <span>Receive alerts when new messages arrive</span>
                                </div>
                                <button
                                    type="button"
                                    className={`ts-switch ${notifications ? "on" : ""}`}
                                    onClick={() => setNotifications((prev) => !prev)}
                                    aria-label="Toggle Notifications"
                                >
                                    <span className="ts-switch-thumb" />
                                </button>
                            </div>

                            <div className="ts-divider" />

                            <div className="ts-row">
                                <div>
                                    <strong>Read Receipts</strong>
                                    <span>Let friends see when you have read their messages</span>
                                </div>
                                <button
                                    type="button"
                                    className={`ts-switch ${readReceipts ? "on" : ""}`}
                                    onClick={() => setReadReceipts((prev) => !prev)}
                                    aria-label="Toggle Read Receipts"
                                >
                                    <span className="ts-switch-thumb" />
                                </button>
                            </div>
                        </div>

                        <div className="ts-card">
                            <div className="ts-card-title">
                                <Lock size={16} className="ts-accent-icon" />
                                <h4>Security</h4>
                            </div>

                            <div className="ts-row">
                                <div>
                                    <strong>Two-Step Email OTP</strong>
                                    <span>Active on every sign-in for extra protection</span>
                                </div>
                                <span className="ts-status-text">Enabled</span>
                            </div>
                        </div>

                        <div className="ts-card">
                            <div className="ts-card-title">
                                <LogOut size={16} className="ts-danger-icon" />
                                <h4>Session & Danger Zone</h4>
                            </div>

                            <div className="ts-row">
                                <div>
                                    <strong>Sign Out</strong>
                                    <span>End your current TellHub session on this device</span>
                                </div>
                                <button
                                    type="button"
                                    className="ts-secondary-btn"
                                    onClick={handleLogout}
                                >
                                    <LogOut size={15} />
                                    <span>Logout</span>
                                </button>
                            </div>

                            <div className="ts-divider" />

                            <div className="ts-row">
                                <div>
                                    <strong>Delete Account Permanently</strong>
                                    <span>Erase your account and all data forever via OTP</span>
                                </div>
                                {!confirmingDelete && (
                                    <button
                                        type="button"
                                        className="ts-logout-btn"
                                        onClick={() => {
                                            setConfirmingDelete(true);
                                            setDeleteOtpSent(false);
                                            setDeleteOtp("");
                                        }}
                                    >
                                        <Trash2 size={15} />
                                        <span>Delete Account</span>
                                    </button>
                                )}
                            </div>

                            {confirmingDelete && (
                                <form className="ts-inline-form" onSubmit={handleConfirmDeleteAccount}>
                                    {!deleteOtpSent ? (
                                        <div className="ts-form-stack">
                                            <p className="ts-helper-text">
                                                This action cannot be undone. We will send an OTP to{" "}
                                                <strong>{user?.email}</strong> to confirm deletion.
                                            </p>
                                            <div className="ts-form-actions">
                                                <button
                                                    type="button"
                                                    className="ts-logout-btn"
                                                    disabled={processingDelete}
                                                    onClick={handleSendDeleteOtp}
                                                >
                                                    {processingDelete ? "Sending OTP..." : "Send Deletion OTP"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="ts-cancel-btn"
                                                    onClick={() => setConfirmingDelete(false)}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="ts-form-stack">
                                            <p className="ts-helper-text">
                                                Enter the 6-digit OTP sent to {user?.email}
                                            </p>
                                            <input
                                                type="text"
                                                maxLength={6}
                                                className="ts-input"
                                                value={deleteOtp}
                                                onChange={(e) => setDeleteOtp(e.target.value)}
                                                placeholder="Enter 6-digit OTP"
                                                required
                                            />
                                            <div className="ts-form-actions">
                                                <button
                                                    type="submit"
                                                    className="ts-logout-btn"
                                                    disabled={processingDelete}
                                                >
                                                    {processingDelete
                                                        ? "Deleting..."
                                                        : "Confirm Permanent Delete"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="ts-cancel-btn"
                                                    onClick={() => {
                                                        setConfirmingDelete(false);
                                                        setDeleteOtpSent(false);
                                                    }}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </form>
                            )}
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
