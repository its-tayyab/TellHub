"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "./Auth/actions/CheckUser"; // Fixed: { Check } import kiya
import HomeClient from "@/Components/HomeClient";
import "@/styles/TellHubChat.css";

export default function HomePage() {
  const router = useRouter(); // Fixed: useEffect se pehle declare kiya
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    async function verifyAndLoad() {
      const key = localStorage.getItem("tellhub_key")?.trim() || "";
      const email = localStorage.getItem("tellhub_email")?.trim() || "";

      if (!email || !key) {
        router.replace("/Auth");
        return;
      }

      const res = await Check({ email, key });

      if (!res.success) {
        localStorage.removeItem("tellhub_key");
        localStorage.removeItem("tellhub_email");
        localStorage.removeItem("tellhub_name");
        router.replace("/Auth");
        return;
      }

      // Fresh username localStorage mein update kar dein (agar change hua ho)
      if (res.user?.username) {
        localStorage.setItem("tellhub_name", res.user.username);
      }

      setVerified(true);
    }

    verifyAndLoad();
  }, [router]);

  if (!verified) {
    return (
      <div className="th-loader-screen">
        <div className="th-spinner" />
        <p>Verifying session...</p>
      </div>
    );
  }

  return <HomeClient />;
}
