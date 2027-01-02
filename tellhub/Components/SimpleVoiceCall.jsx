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

function getFriendlyMicError(err) {
    const name = err?.name || "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        return "Mic permission denied. Browser site settings mein mic allow karo.";
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        return "Is device par koi microphone nahi mila.";
    }
    if (name === "NotReadableError" || name === "TrackStartError") {
        return "Mic kisi aur app ne busy kiya hua hai.";
    }
    if (name === "SecurityError") {
        return "Mobile mic ke liye HTTPS ya localhost zaroori hai.";
    }
    return err?.message || "Mic access fail ho gaya.";
}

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

        stopCallRingtone();

        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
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

        setSeconds(0);
        setMuted(false);
        setNeedsAudioTap(false);
        setStatus("idle");
        setPeerInfo(null);
        onClose?.();

        setTimeout(() => {
            closingRef.current = false;
        }, 200);
    }, [onClose]);

    const requestMicStream = useCallback(async () => {
        const nav = typeof window !== "undefined" ? window.navigator : null;
        const isLocal =
            typeof window !== "undefined" &&
            (window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1");

        if (typeof window !== "undefined" && !window.isSecureContext && !isLocal) {
            throw new Error("Mobile mic ke liye HTTPS ya localhost zaroori hai.");
        }

        const getUserMediaFn =
            nav?.mediaDevices?.getUserMedia?.bind(nav.mediaDevices) ||
            nav?.getUserMedia?.bind(nav) ||
            nav?.webkitGetUserMedia?.bind(nav);

        if (!getUserMediaFn) {
            throw new Error("Is browser mein microphone API available nahi hai.");
        }

        const constraints = {
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
            },
            video: false,
        };

        if (nav?.mediaDevices?.getUserMedia) {
            return nav.mediaDevices.getUserMedia(constraints);
        }

        return new Promise((resolve, reject) => {
            getUserMediaFn({ audio: true, video: false }, resolve, reject);
        });
    }, []);

    useEffect(() => {
        if (!callTo?.email) return;

        let cancelled = false;
        closingRef.current = false;
        savedLogRef.current = false;

        async function startOutgoingCall() {
            const targetEmail = callTo.email.toLowerCase().trim();
            const targetName = callTo.name || targetEmail;

            const info = {
                email: targetEmail,
                name: targetName,
                role: "caller",
            };
            peerInfoRef.current = info;
            setPeerInfo(info);
            setIsPeerOnline(true);
            setStatus("calling");
            startCallRingtone();

            try {
                const localStream = await requestMicStream();
                if (cancelled) {
                    localStream.getTracks().forEach((t) => t.stop());
                    return;
                }
                streamRef.current = localStream;

                const { default: Peer } = await import("peerjs");
                if (cancelled) return;

                const peer = new Peer(undefined, PEER_CONFIG);
                peerRef.current = peer;

                peer.on("open", (myPeerId) => {
                    if (cancelled) return;
                    socket.emit("voice_call", {
                        toEmail: targetEmail,
                        callerName: myName,
                        callerEmail: myEmail,
                        peerId: myPeerId,
                    });
                });

                peer.on("call", (incomingCall) => {
                    if (cancelled || !streamRef.current) return;
                    stopCallRingtone();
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
                    console.error("PeerJS caller error:", err);
                });
            } catch (err) {
                console.error("Mic Error:", err);
                showAlert(getFriendlyMicError(err));
                stopEverything();
            }
        }

        startOutgoingCall();

        return () => {
            cancelled = true;
        };
    }, [callTo, myEmail, myName, requestMicStream, attachRemoteStream, stopEverything]);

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
            startCallRingtone();
            showCallBrowserNotification(callerName, fromEmail);
        };

        const onOffline = async () => {
            stopCallRingtone();
            setIsPeerOnline(false);
            setStatus("offline");

            if (callTo?.email && myEmail && !savedLogRef.current) {
                savedLogRef.current = true;
                await SaveCallLog({
                    callerEmail: myEmail,
                    callerName: myName,
                    receiverEmail: callTo.email,
                    receiverName: callTo.name || callTo.email,
                    duration: "Offline / Missed",
                });
            }

            setTimeout(() => {
                stopEverything();
            }, 2200);
        };

        const onEnded = () => {
            showAlert("Call ended");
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
    }, [callTo, myEmail, myName, stopEverything]);

    async function acceptCall() {
        const currentPeer = peerInfoRef.current;
        if (!currentPeer?.peerId) return;

        try {
            stopCallRingtone();
            const stream = await requestMicStream();
            streamRef.current = stream;

            const { default: Peer } = await import("peerjs");
            const peer = new Peer(undefined, PEER_CONFIG);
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
                console.error("PeerJS receiver error:", err);
                stopEverything();
            });
        } catch (err) {
            console.error("Accept Call Error:", err);
            showAlert(getFriendlyMicError(err));
            stopEverything();
        }
    }

    async function endCall() {
        stopCallRingtone();
        const currentPeer = peerInfoRef.current;

        if (currentPeer?.email) {
            socket.emit("end_voice_call", { toEmail: currentPeer.email });

            const durationStr = connectedRef.current
                ? formatDuration(secondsRef.current)
                : "Missed";

            const isCaller = currentPeer.role === "caller";
            if (myEmail && !savedLogRef.current) {
                savedLogRef.current = true;
                await SaveCallLog({
                    callerEmail: isCaller ? myEmail : currentPeer.email,
                    callerName: isCaller ? myName : currentPeer.name,
                    receiverEmail: isCaller ? currentPeer.email : myEmail,
                    receiverName: isCaller ? currentPeer.name : myName,
                    duration: durationStr,
                });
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
