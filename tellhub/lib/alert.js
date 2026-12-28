"use client";

export function showAlert(message) {
    if (typeof window === "undefined") return;

    // Agar pehle se koi alert screen par hai to usay hata dein
    const existingAlert = document.getElementById("tellhub-custom-alert");
    if (existingAlert) {
        existingAlert.remove();
    }

    // Alert container banayein
    const alertBox = document.createElement("div");
    alertBox.id = "tellhub-custom-alert";
    alertBox.innerText = message;

    // Modern styling (TellHub purple theme ke mutabiq)
    Object.assign(alertBox.style, {
        position: "fixed",
        top: "24px",
        right: "24px",
        backgroundColor: "#3b0764",
        color: "#ffffff",
        padding: "14px 22px",
        borderRadius: "12px",
        fontSize: "14px",
        fontWeight: "500",
        fontFamily: "system-ui, -apple-system, sans-serif",
        boxShadow: "0 10px 25px rgba(59, 7, 100, 0.25)",
        border: "1px solid #a855f7",
        zIndex: "99999",
        opacity: "0",
        transform: "translateY(-15px)",
        transition: "all 0.3s ease",
    });

    document.body.appendChild(alertBox);

    // Smooth fade-in animation
    requestAnimationFrame(() => {
        alertBox.style.opacity = "1";
        alertBox.style.transform = "translateY(0)";
    });

    // 3.5 seconds baad khud hi khatam ho jaye
    setTimeout(() => {
        alertBox.style.opacity = "0";
        alertBox.style.transform = "translateY(-15px)";
        setTimeout(() => {
            alertBox.remove();
        }, 300);
    }, 3500);
}
