"use client";

import { useEffect, useRef, useState } from "react";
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


export default function SimpleVoiceCall({ myEmail, myName, callTo, onClose }) {
    // status: "idle" | "calling" | "incoming" | "connected" | "offline"
    const [status, setStatus] = useState("idle");
    const [peerInfo, setPeerInfo] = useState(null);
    const [isPeerOnline, setIsPeerOnline] = useState(true);
    const [muted, setMuted] = useState(false);
    const [seconds, setSeconds] = useState(0);

    const peerRef = useRef(null);
    const callRef = useRef(null);
    const streamRef = useRef(null);
    const audioRef = useRef(null);
    const secondsRef = useRef(0);
    const connectedRef = useRef(false);
    const peerInfoRef = useRef(null);
    const closingRef = useRef(false);

    useEffect(() => {
        peerInfoRef.current = peerInfo;
    }, [peerInfo]);

    // Call Duration Timer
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

    function stopEverything() {
        if (closingRef.current) return;
        closingRef.current = true;

        stopCallRingtone();
        streamRef.current?.getTracks().forEach((t) => t.stop());
        try {
            callRef.current?.close();
        } catch { }
        try {
            peerRef.current?.destroy();
        } catch { }

        streamRef.current = null;
        callRef.current = null;
        peerRef.current = null;
        secondsRef.current = 0;
        connectedRef.current = false;
        peerInfoRef.current = null;

        setSeconds(0);
        setMuted(false);
        setStatus("idle");
        setPeerInfo(null);
        onClose?.();

        setTimeout(() => {
            closingRef.current = false;
        }, 150);
    }

    // 1. Outgoing Call Start + Online/Offline Check
    useEffect(() => {
        if (!callTo?.email) return;

        let cancelled = false;

        async function startCall() {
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

            const { default: Peer } = await import("peerjs");
            if (cancelled) return;

            const peer = new Peer();
            peerRef.current = peer;

            peer.on("open", (myPeerId) => {
                if (cancelled) return;
                socket.emit("voice_call", {
                    toEmail: targetEmail,
                    callerName: myName,
                    peerId: myPeerId,
                });
            });

            peer.on("call", async (incomingCall) => {
                try {
                    stopCallRingtone();
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    if (cancelled) {
                        stream.getTracks().forEach((t) => t.stop());
                        return;
                    }
                    streamRef.current = stream;
                    incomingCall.answer(stream);
                    callRef.current = incomingCall;
                    setStatus("connected");

                    incomingCall.on("stream", (remoteStream) => {
                        if (audioRef.current) audioRef.current.srcObject = remoteStream;
                    });
                    incomingCall.on("close", () => stopEverything());
                } catch (err) {
                    console.error("Mic Error:", err);
                    showAlert("Microphone permission denied");
                    stopEverything();
                }
            });

            peer.on("error", (err) => {
                console.error("PeerJS Error:", err);
            });
        }

        startCall();

        return () => {
            cancelled = true;
        };
    }, [callTo, myName]);

    // 2. Socket Listeners (Incoming, Offline, Live Status & End Call)
    useEffect(() => {
        const onIncoming = ({ fromEmail, callerName, peerId }) => {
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

            if (callTo?.email && myEmail) {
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
    }, [callTo, myEmail, myName]);

    // 3. Accept Incoming Call
    async function acceptCall() {
        const currentPeer = peerInfoRef.current;
        if (!currentPeer?.peerId) return;

        try {
            stopCallRingtone();
            const { default: Peer } = await import("peerjs");
            const peer = new Peer();
            peerRef.current = peer;

            peer.on("open", async () => {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                streamRef.current = stream;

                const call = peer.call(currentPeer.peerId, stream);
                callRef.current = call;
                setStatus("connected");

                call.on("stream", (remoteStream) => {
                    if (audioRef.current) audioRef.current.srcObject = remoteStream;
                });
                call.on("close", () => stopEverything());
            });
        } catch (err) {
            console.error("Accept Call Error:", err);
            showAlert("Microphone permission denied");
            stopEverything();
        }
    }

    // 4. End / Reject Call + Save Call Log
    async function endCall() {
        stopCallRingtone();
        const currentPeer = peerInfoRef.current;

        if (currentPeer?.email) {
            socket.emit("end_voice_call", { toEmail: currentPeer.email });

            const durationStr = connectedRef.current
                ? formatDuration(secondsRef.current)
                : "Missed";

            const isCaller = currentPeer.role === "caller";
            if (myEmail) {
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

    return (
        <>
            <audio ref={audioRef} autoPlay />

            {status !== "idle" && (
                <div className="th-voice-overlay">
                    <div className="th-voice-modal">
                        {/* Online / Offline Status Pill */}
                        <div className={`th-voice-pill ${isPeerOnline ? "online" : "offline"}`}>
                            {isPeerOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
                            <span>{isPeerOnline ? "Online" : "Offline"}</span>
                        </div>

                        {/* Animated Pulse Avatar */}
                        <div className={`th-voice-ring ${status === "offline" ? "stopped" : ""}`}>
                            <div className="th-voice-avatar">
                                {peerInfo?.name?.[0]?.toUpperCase() || "U"}
                            </div>
                        </div>

                        {/* Caller / Receiver Name & Email */}
                        <h3 className="th-voice-name">{peerInfo?.name}</h3>
                        <span className="th-voice-email">{peerInfo?.email}</span>

                        {/* Call State / Live Duration */}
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

                        {/* Controls */}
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
