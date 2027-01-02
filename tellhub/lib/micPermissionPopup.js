export function askMicPermissionWithPopup(options = {}) {
    const title = options.title || "Microphone Access Required";
    const message =
        options.message ||
        "TellHub needs access to your microphone to start and hear your voice call on mobile and PC.";
    const allowText = options.allowText || "Allow Microphone";
    const cancelText = options.cancelText || "Cancel";

    return new Promise((resolve) => {
        if (typeof window === "undefined" || typeof document === "undefined") {
            resolve({ ok: false, reason: "Browser environment not available." });
            return;
        }

        const host = window.location.hostname;
        const isLocal = host === "localhost" || host === "127.0.0.1";
        if (!window.isSecureContext && !isLocal) {
            resolve({
                ok: false,
                reason: "Microphone permission requires HTTPS or localhost on mobile.",
            });
            return;
        }

        const existing = document.getElementById("th-mic-permission-modal");
        if (existing) existing.remove();

        const overlay = document.createElement("div");
        overlay.id = "th-mic-permission-modal";
        overlay.style.cssText = [
            "position:fixed",
            "inset:0",
            "z-index:99999",
            "display:flex",
            "align-items:center",
            "justify-content:center",
            "padding:16px",
            "background:rgba(0,0,0,0.72)",
            "backdrop-filter:blur(4px)",
        ].join(";");

        const card = document.createElement("div");
        card.style.cssText = [
            "width:100%",
            "max-width:380px",
            "border-radius:18px",
            "background:#141418",
            "color:#ffffff",
            "border:1px solid rgba(255,255,255,0.12)",
            "padding:22px",
            "box-shadow:0 20px 50px rgba(0,0,0,0.45)",
            "font-family:system-ui,-apple-system,sans-serif",
        ].join(";");

        const heading = document.createElement("h3");
        heading.textContent = title;
        heading.style.cssText = "margin:0 0 8px;font-size:18px;font-weight:600;";

        const desc = document.createElement("p");
        desc.textContent = message;
        desc.style.cssText =
            "margin:0 0 14px;font-size:14px;line-height:1.5;color:#b4b4be;";

        const statusText = document.createElement("p");
        statusText.style.cssText =
            "margin:0 0 16px;font-size:12px;line-height:1.4;color:#f87171;min-height:16px;";

        const actions = document.createElement("div");
        actions.style.cssText = "display:flex;gap:10px;justify-content:flex-end;";

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.textContent = cancelText;
        cancelBtn.style.cssText = [
            "padding:10px 14px",
            "border-radius:10px",
            "border:1px solid rgba(255,255,255,0.16)",
            "background:transparent",
            "color:#e4e4e7",
            "font-size:13px",
            "cursor:pointer",
        ].join(";");

        const allowBtn = document.createElement("button");
        allowBtn.type = "button";
        allowBtn.textContent = allowText;
        allowBtn.style.cssText = [
            "padding:10px 16px",
            "border-radius:10px",
            "border:none",
            "background:#16a34a",
            "color:#ffffff",
            "font-size:13px",
            "font-weight:600",
            "cursor:pointer",
        ].join(";");

        function cleanup(result) {
            overlay.remove();
            resolve(result);
        }

        cancelBtn.addEventListener("click", () => {
            cleanup({ ok: false, reason: "Microphone permission cancelled by user." });
        });

        allowBtn.addEventListener("click", async () => {
            allowBtn.disabled = true;
            allowBtn.textContent = "Requesting...";
            statusText.textContent = "";

            try {
                const mediaDevices = navigator?.mediaDevices;
                if (!mediaDevices || typeof mediaDevices.getUserMedia !== "function") {
                    statusText.textContent =
                        "This browser does not support microphone access here.";
                    allowBtn.disabled = false;
                    allowBtn.textContent = allowText;
                    return;
                }

                const stream = await mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                    },
                    video: false,
                });

                cleanup({ ok: true, stream });
            } catch (err) {
                const errName = err?.name || "Error";
                if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
                    statusText.textContent =
                        "Permission denied. Open browser site settings, allow Microphone, and try again.";
                } else if (errName === "NotFoundError") {
                    statusText.textContent = "No microphone was found on this device.";
                } else if (errName === "NotReadableError") {
                    statusText.textContent =
                        "Microphone is currently in use by another app.";
                } else {
                    statusText.textContent = `${errName}: ${err?.message || "Unable to access microphone."}`;
                }
                allowBtn.disabled = false;
                allowBtn.textContent = allowText;
            }
        });

        actions.appendChild(cancelBtn);
        actions.appendChild(allowBtn);
        card.appendChild(heading);
        card.appendChild(desc);
        card.appendChild(statusText);
        card.appendChild(actions);
        overlay.appendChild(card);
        document.body.appendChild(overlay);
    });
}
