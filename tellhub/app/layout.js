// app/layout.js
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-heading",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

export const metadata = {
  title: {
    default: "TellHub - Real-Time Chat & Online Communication App",
    template: "%s | TellHub", // Har sub-page ke title ke aakhir mein "| TellHub" khud lag jayega
  },
  description:
    "TellHub is a fast and secure online communication platform where you can chat, connect, and stay in touch with friends and family anytime, anywhere.",
  keywords: [
    "TellHub",
    "online chat app",
    "real-time messaging",
    "chat with friends",
    "communication platform",
  ],
  verification: {
    google: "dX175ylg5wRtJHsT4sow6UjYID_1b4jbMNbPDK-qSi8",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${outfit.variable} ${jakarta.variable}`}>
      <body className={jakarta.className}>{children}</body>
    </html>
  );
}
