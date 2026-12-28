"use client";

import { useRouter, usePathname } from "next/navigation";
import {
    House,
    Sparkles,
    Phone,
    Users,
    Settings,
    ShieldCheck,
    ChevronLeft,
    PanelLeft,
} from "lucide-react";
import  "@/styles/TellHubSlidBar.css";

const menuItems = [
    { name: "Home", icon: House, route: "/" },
    { name: "Ask AI", icon: Sparkles, route: "/AskAI" },
    { name: "Calls", icon: Phone, route: "/Calls" },
    // { name: "Groups", icon: Users, route: "/Groups" },
    { name: "Settings", icon: Settings, route: "/Settings" },
    { name: "Privacy Policy", icon: ShieldCheck, route: "/PrivacyPolicy" },
];

export default function SlidBar({
    isCollapsed = false,
    setIsCollapsed,
    setActiveTab,
    onTabChange,
}) {
    const router = useRouter();
    const pathname = usePathname();

    function handleMenuClick(item) {
        setActiveTab?.(item.name);
        onTabChange?.(item.name);

        if (item.route) {
            router.push(item.route);
        }
    }

    return (
        <aside className={`th-sidebar ${isCollapsed ? "is-collapsed" : ""}`}>
            <div className="th-brand">
                <div className="th-brand-logo">T</div>
                {!isCollapsed && <span className="th-brand-name">TellHub</span>}

                <button
                    type="button"
                    className="th-toggle"
                    onClick={() => setIsCollapsed?.(!isCollapsed)}
                    aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    {isCollapsed ? <PanelLeft size={18} /> : <ChevronLeft size={18} />}
                </button>
            </div>

            <nav className="th-navigation">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                        item.route === "/"
                            ? pathname === "/"
                            : pathname?.startsWith(item.route);

                    return (
                        <button
                            key={item.name}
                            type="button"
                            title={item.name}
                            onClick={() => handleMenuClick(item)}
                            className={`th-nav-item ${isActive ? "active" : ""}`}
                        >
                            <Icon size={18} />
                            {!isCollapsed && <span className="th-nav-label">{item.name}</span>}
                        </button>
                    );
                })}
            </nav>
        </aside>
    );
}
