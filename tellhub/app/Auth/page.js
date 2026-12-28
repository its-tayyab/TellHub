import "@/styles/SingUp.css";
import { signIn } from "@/auth";
import Condition from "./Condition";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Login & Sign Up", // Layout template ki wajah se "Login & Sign Up | TellHub" ban jayega
  description:
    "Sign in to your TellHub account or create a new one to chat and connect with friends and family in real time.",
};

export default function Page() {
  async function handleGoogleSignIn() {
    "use server";
    await signIn("google", { redirectTo: "/" });
  }


  return (
    <div className="container">
      {/* Left Half: Mascot Section */}
      <div className="cartoon">
        <div className="mascot-glow">
          <img className="image" src="/logo.jpg" alt="TellHub Mascot" />
        </div>
        <h2>Welcome to TellHub</h2>
        <p>Fast, free & real-time group chatting with your friends</p>
      </div>

      {/* Right Half: Form Section */}
      <div className="form-section">
        <Condition onGoogleSignIn={handleGoogleSignIn} />
      </div>
    </div>
  );
}
