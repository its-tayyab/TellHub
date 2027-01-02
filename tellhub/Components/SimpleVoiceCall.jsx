"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Phone, PhoneOff, Mic, MicOff, Wifi, WifiOff, Volume2 } from "lucide-react";
import {
    socket,
    startCallRingtone,
    stopCallRingtone,
    showCallBrowserNotification,
} from "@/lib/socket";
import { SaveCallLog } from "@/actions/SaveCallLog";
import { showAlert } from "@/lib/alert";
import "@/styles/TellHubChat.css";

const PEER_CONFIG = {
    config: {
        iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
        ],
    },
};

export default function SimpleVoiceCall({ myEmail, myName, callTo, onClose }) {
    const [status, setStatus] = useState("idle");
    const [peerInfo, setPeerInfo] = useState(null);
    const [isPeerOnline, setIsPeerOnline] = useState(true);
    const [muted, setMuted] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [needsAudioTap, setNeedsAudioTap] = useState(false);

    const peerRef = useRef(null);
    const callRef = useRef(null);
    const streamRef = useRef(null);
    const audioRef = useRef(null);
    const secondsRef = useRef(0);
    const connectedRef = useRef(false);
    const peerInfoRef = useRef(null);
    const closingRef = useRef(false);
    const savedLogRef = useRef(false);
    const lastCallEmailRef = useRef("");

    useEffect(() => {
        peerInfoRef.current = peerInfo;
    }, [peerInfo]);

    useEffect(() => {
        if (status !== "connected") return;
        connectedRef.current = true;
        const timer = setInterval(() => {
            setSeconds((prev) => {
                const next = prev + 1;
                secondsRef.current = next;
                return next;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [status]);

    function formatDuration(sec) {
        const mins = Math.floor(sec / 60).toString().padStart(2, "0");
        const rem = (sec % 60).toString().padStart(2, "0");
        return `${mins}:${rem}`;
    }

    const attachRemoteStream = useCallback(async (remoteStream) => {
        const audioEl = audioRef.current;
        if (!audioEl || !remoteStream) return;
        audioEl.srcObject = remoteStream;
        audioEl.muted = false;
        try {
            await audioEl.play();
            setNeedsAudioTap(false);
        } catch {
            setNeedsAudioTap(true);
        }
    }, []);

    const stopEverything = useCallback(() => {
        if (closingRef.current) return;
        closingRef.current = true;

        try {
            stopCallRingtone();
        } catch {}

        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => {
                try {
                    t.stop();
                } catch {}
            });
            streamRef.current = null;
        }

        try {
            callRef.current?.close();
        } catch {}
        callRef.current = null;

        try {
            peerRef.current?.destroy();
        } catch {}
        peerRef.current = null;

        if (audioRef.current) {
            audioRef.current.srcObject = null;
        }

        secondsRef.current = 0;
        connectedRef.current = false;
        peerInfoRef.current = null;
        savedLogRef.current = false;
        lastCallEmailRef.current = "";

        setSeconds(0);
        setMuted(false);
        setNeedsAudioTap(false);
        setStatus("idle");
        setPeerInfo(null);

        try {
            onClose?.();
        } catch {}

        setTimeout(() => {
            closingRef.current = false;
        }, 200);
    }, [onClose]);

    async function getMicStreamSafe() {
        if (typeof window === "undefined") {
            throw new Error("SSR: window unavailable");
        }

        const host = window.location.hostname;
        const isLocal = host === "localhost" || host === "127.0.0.1";
        if (!window.isSecureContext && !isLocal) {
            throw new Error("HTTP block: mobile par HTTPS ya localhost zaroori hai");
        }

        const mediaDevices = window.navigator && window.navigator.mediaDevices;
        if (!mediaDevices || typeof mediaDevices.getUserMedia !== "function") {
            throw new Error("getUserMedia unavailable is browser par");
        }

        return await mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
            },
            video: false,
        });
    }

    const callEmail = callTo?.email ? callTo.email.toLowerCase().trim() : "";
    const callName = callTo?.name || callEmail;

    useEffect(() => {
        if (!callEmail) return;
        if (lastCallEmailRef.current === callEmail && peerRef.current) return;
        lastCallEmailRef.current = callEmail;

        let cancelled = false;
        closingRef.current = false;
        savedLogRef.current = false;

        async function startOutgoingCall() {
            const info = {
                email: callEmail,
                name: callName,
                role: "caller",
            };
            peerInfoRef.current = info;
            setPeerInfo(info);
            setIsPeerOnline(true);
            setStatus("calling");

            try {
                startCallRingtone();
            } catch {}

            try {
                const localStream = await getMicStreamSafe();
                if (cancelled) {
                    localStream.getTracks().forEach((t) => t.stop());
                    return;
                }
                streamRef.current = localStream;

                const peerModule = await import("peerjs");
                const PeerClass = peerModule.default || peerModule.Peer;
                if (cancelled) return;

                const peer = new PeerClass(undefined, PEER_CONFIG);
                peerRef.current = peer;

                peer.on("open", (myPeerId) => {
                    if (cancelled) return;
                    socket.emit("voice_call", {
                        toEmail: callEmail,
                        callerName: myName,
                        callerEmail: myEmail,
                        peerId: myPeerId,
                    });
                });

                peer.on("call", (incomingCall) => {
                    if (cancelled || !streamRef.current) return;
                    try {
                        stopCallRingtone();
                    } catch {}
                    incomingCall.answer(streamRef.current);
                    callRef.current = incomingCall;
                    setStatus("connected");

                    incomingCall.on("stream", (remoteStream) => {
                        attachRemoteStream(remoteStream);
                    });
                    incomingCall.on("close", () => stopEverything());
                    incomingCall.on("error", () => stopEverything());
                });

                peer.on("error", (err) => {
                    showAlert(`Peer error: ${err?.type || err?.message || "unknown"}`);
                });
            } catch (err) {
                const label = `${err?.name || "Error"}: ${err?.message || "Mic failed"}`;
                showAlert(label);
                stopEverything();
            }
        }

        startOutgoingCall();

        return () => {
            cancelled = true;
        };
    }, [callEmail, callName, myEmail, myName, attachRemoteStream, stopEverything]);

    useEffect(() => {
        const onIncoming = ({ fromEmail, callerName, peerId }) => {
            if (peerInfoRef.current) return;

            const info = {
                email: fromEmail?.toLowerCase().trim(),
                name: callerName || fromEmail,
                peerId,
                role: "receiver",
            };
            peerInfoRef.current = info;
            setPeerInfo(info);
            setIsPeerOnline(true);
            setStatus("incoming");

            try {
                startCallRingtone();
                showCallBrowserNotification(callerName, fromEmail);
            } catch {}
        };

        const onOffline = async () => {
            try {
                stopCallRingtone();
            } catch {}
            setIsPeerOnline(false);
            setStatus("offline");

            if (callEmail && myEmail && !savedLogRef.current) {
                savedLogRef.current = true;
                try {
                    await SaveCallLog({
                        callerEmail: myEmail,
                        callerName: myName,
                        receiverEmail: callEmail,
                        receiverName: callName,
                        duration: "Offline / Missed",
                    });
                } catch {}
            }

            setTimeout(() => {
                stopEverything();
            }, 2200);
        };

        const onEnded = () => {
            try {
                showAlert("Call ended");
            } catch {}
            stopEverything();
        };

        const onUserOffline = ({ email }) => {
            const current = peerInfoRef.current;
            if (current?.email && email?.toLowerCase().trim() === current.email) {
                setIsPeerOnline(false);
            }
        };

        const onUserOnline = ({ email }) => {
            const current = peerInfoRef.current;
            if (current?.email && email?.toLowerCase().trim() === current.email) {
                setIsPeerOnline(true);
            }
        };

        socket.on("incoming_voice_call", onIncoming);
        socket.on("voice_call_offline", onOffline);
        socket.on("voice_call_ended", onEnded);
        socket.on("user_offline", onUserOffline);
        socket.on("user_online", onUserOnline);

        return () => {
            socket.off("incoming_voice_call", onIncoming);
            socket.off("voice_call_offline", onOffline);
            socket.off("voice_call_ended", onEnded);
            socket.off("user_offline", onUserOffline);
            socket.off("user_online", onUserOnline);
        };
    }, [callEmail, callName, myEmail, myName, stopEverything]);

    async function acceptCall() {
        const currentPeer = peerInfoRef.current;
        if (!currentPeer?.peerId) return;

        try {
            try {
                stopCallRingtone();
            } catch {}

            const stream = await getMicStreamSafe();
            streamRef.current = stream;

            const peerModule = await import("peerjs");
            const PeerClass = peerModule.default || peerModule.Peer;
            const peer = new PeerClass(undefined, PEER_CONFIG);
            peerRef.current = peer;

            peer.on("open", () => {
                const call = peer.call(currentPeer.peerId, stream);
                callRef.current = call;
                setStatus("connected");

                call.on("stream", (remoteStream) => {
                    attachRemoteStream(remoteStream);
                });
                call.on("close", () => stopEverything());
                call.on("error", () => stopEverything());
            });

            peer.on("error", (err) => {
                showAlert(`Peer error: ${err?.type || err?.message || "unknown"}`);
                stopEverything();
            });
        } catch (err) {
            const label = `${err?.name || "Error"}: ${err?.message || "Accept failed"}`;
            showAlert(label);
            stopEverything();
        }
    }

    async function endCall() {
        try {
            stopCallRingtone();
        } catch {}

        const currentPeer = peerInfoRef.current;

        if (currentPeer?.email) {
            socket.emit("end_voice_call", { toEmail: currentPeer.email });

            const durationStr = connectedRef.current
                ? formatDuration(secondsRef.current)
                : "Missed";

            const isCaller = currentPeer.role === "caller";
            if (myEmail && !savedLogRef.current) {
                savedLogRef.current = true;
                try {
                    await SaveCallLog({
                        callerEmail: isCaller ? myEmail : currentPeer.email,
                        callerName: isCaller ? myName : currentPeer.name,
                        receiverEmail: isCaller ? currentPeer.email : myEmail,
                        receiverName: isCaller ? currentPeer.name : myName,
                        duration: durationStr,
                    });
                } catch {}
            }
        }
        stopEverything();
    }

    function toggleMute() {
        if (!streamRef.current) return;
        const nextMuted = !muted;
        streamRef.current.getAudioTracks().forEach((t) => {
            t.enabled = !nextMuted;
        });
        setMuted(nextMuted);
    }

    async function enableAudioManually() {
        if (!audioRef.current) return;
        try {
            await audioRef.current.play();
            setNeedsAudioTap(false);
        } catch {}
    }

    return (
        <>
            <audio ref={audioRef} autoPlay playsInline />

            {status !== "idle" && (
                <div className="th-voice-overlay">
                    <div className="th-voice-modal">
                        <div className={`th-voice-pill ${isPeerOnline ? "online" : "offline"}`}>
                            {isPeerOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
                            <span>{isPeerOnline ? "Online" : "Offline"}</span>
                        </div>

                        <div className={`th-voice-ring ${status === "offline" ? "stopped" : ""}`}>
                            <div className="th-voice-avatar">
                                {peerInfo?.name?.[0]?.toUpperCase() || "U"}
                            </div>
                        </div>

                        <h3 className="th-voice-name">{peerInfo?.name}</h3>
                        <span className="th-voice-email">{peerInfo?.email}</span>

                        <div className="th-voice-state">
                            {status === "calling" && "Ringing..."}
                            {status === "incoming" && "Incoming Voice Call..."}
                            {status === "offline" && (
                                <span style={{ color: "#ef4444", fontWeight: 600 }}>
                                    User is Offline
                                </span>
                            )}
                            {status === "connected" && (
                                <span className="th-voice-timer">
                                    <Volume2 size={15} />
                                    {formatDuration(seconds)}
                                </span>
                            )}
                        </div>

                        {needsAudioTap && (
                            <button
                                type="button"
                                onClick={enableAudioManually}
                                style={{ marginBottom: 12, padding: "6px 14px", borderRadius: 999 }}
                            >
                                Tap to enable speaker audio
                            </button>
                        )}

                        {status !== "offline" && (
                            <div className="th-voice-controls">
                                {status === "incoming" && (
                                    <button
                                        type="button"
                                        className="th-vbtn accept"
                                        onClick={acceptCall}
                                        title="Accept Call"
                                    >
                                        <Phone size={20} />
                                    </button>
                                )}

                                {status === "connected" && (
                                    <button
                                        type="button"
                                        className={`th-vbtn mute ${muted ? "is-muted" : ""}`}
                                        onClick={toggleMute}
                                        title={muted ? "Unmute Mic" : "Mute Mic"}
                                    >
                                        {muted ? <MicOff size={20} /> : <Mic size={20} />}
                                    </button>
                                )}

                                <button
                                    type="button"
                                    className="th-vbtn hangup"
                                    onClick={endCall}
                                    title={status === "incoming" ? "Reject Call" : "End Call"}
                                >
                                    <PhoneOff size={20} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
