export async function sendOtpToEmail(email, customOtp) {
  try {
    if (!email) {
      return {
        success: false,
        error: "Email is required.",
      };
    }

    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.BREVO_SENDER_EMAIL;

    if (!apiKey || !senderEmail) {
      console.error("Missing Brevo environment variables.");
      return {
        success: false,
        error: "Email service configuration missing.",
      };
    }

    const cleanEmail = email.toLowerCase().trim();
    const otp = customOtp
      ? String(customOtp).trim()
      : Math.floor(100000 + Math.random() * 900000).toString();

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: process.env.BREVO_SENDER_NAME || "TellHub",
          email: senderEmail,
        },
        to: [{ email: cleanEmail }],
        subject: `${otp} is your TellHub verification code`,
        htmlContent: `
          <div style="font-family:Arial,sans-serif;background:#f3e8ff;padding:30px;text-align:center;">
            <div style="max-width:450px;margin:auto;background:white;padding:30px;border-radius:18px;">
              <h1 style="color:#6b21a8;">TellHub</h1>
              <h2>Verify Your Email</h2>
              <p>Your 6-digit verification code is:</p>
              <h1 style="letter-spacing:10px;color:#6b21a8;">
                ${otp}
              </h1>
              <p>This OTP expires in 5 minutes.</p>
              <p>Never share this code with anyone.</p>
            </div>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Brevo API Error:", response.status, errorText);
      return {
        success: false,
        error: "Email sending failed.",
      };
    }

    return {
      success: true,
      otp,
      message: `OTP sent successfully`,
    };
  } catch (error) {
    console.error("Send OTP Error:", error);
    return {
      success: false,
      error: "Server error while sending OTP.",
    };
  }
}
