
import { Resend } from "resend";
import dotenv from "dotenv";

// Explicitly load .env.local
dotenv.config({ path: ".env.local" });

const apiKey = process.env.RESEND_API_KEY;

if (!apiKey) {
    console.error("RESEND_API_KEY not found in .env.local");
    process.exit(1);
}

const resend = new Resend(apiKey);

async function sendTestEmail() {
    const { data, error } = await resend.emails.send({
        from: "onboarding@resend.dev",
        to: ["vj13798@gmail.com"],
        subject: "Styled by Vimal - Email Test",
        html: `
            <div style="font-family: Arial; padding: 25px;">
                <h1>Hello from Styled by Vimal!</h1>
                <p>Your Resend email integration is working.</p>
                <p>This is a test email.</p>
            </div>
        `,
    });

    if (error) {
        console.error("Email failed:", error);
        return;
    }

    console.log("Email sent successfully!");
    console.log("Email ID:", data.id);
}

sendTestEmail();
