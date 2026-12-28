"use client";
import React, { useEffect } from "react";
import Link from "next/link";
import { showAlert } from "@/lib/alert";

export default function NotFound() {
  useEffect(() => {
    showAlert("404 - Page Not Found");
  }, []);

  return (
    <div className="not-found-wrapper">
      <div className="not-found-card">
        {/* TellHub Icon */}
        <div className="nf-logo-ring">
          <img src="/icon.jpg" alt="TellHub Logo" className="nf-logo" />
        </div>

        <span className="nf-badge">Error 404</span>

        <h1 className="nf-code">404</h1>
        <h2 className="nf-title">Page Not Found</h2>
        <p className="nf-desc">
          We can't find what you're looking for. Double-check the URL or head back to the home page
        </p>

        <Link href="/" className="nf-home-btn">
          ← Back to TellHub Home
        </Link>
      </div>
    </div>
  );
}
