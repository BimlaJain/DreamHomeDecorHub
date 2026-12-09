
import { Resend } from "resend";

export const runtime = "nodejs";

const resend = new Resend(process.env.RESEND_API_KEY);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

export async function POST(request) {
  try {
    const body = await request.json();

    const { name, email, subject, message } = body ?? {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof subject !== "string" ||
      typeof message !== "string"
    ) {
      return Response.json(
        { success: false, message: "Invalid form data." },
        { status: 400 }
      );
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (
      !cleanName ||
      !cleanEmail ||
      !cleanSubject ||
      !cleanMessage
    ) {
      return Response.json(
        { success: false, message: "Please fill in all fields." },
        { status: 400 }
      );
    }

    if (
      cleanName.length > 100 ||
      cleanEmail.length > 254 ||
      cleanSubject.length > 150 ||
      cleanMessage.length > 5000
    ) {
      return Response.json(
        { success: false, message: "Input exceeds allowed length." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailRegex.test(cleanEmail) ||
      /[\r\n]/.test(cleanEmail)
    ) {
      return Response.json(
        { success: false, message: "Please enter a valid email." },
        { status: 400 }
      );
    }

    if (!process.env.RESEND_API_KEY || !process.env.CONTACT_EMAIL) {
      console.error("Contact API environment variables missing.");

      return Response.json(
        { success: false, message: "Email service unavailable." },
        { status: 500 }
      );
    }

    const safeName = escapeHtml(cleanName);
    const safeEmail = escapeHtml(cleanEmail);
    const safeSubject = escapeHtml(cleanSubject);
    const safeMessage = escapeHtml(cleanMessage).replace(/\n/g, "<br>");

    const { error } = await resend.emails.send({
      from: "StyledByVimal <onboarding@resend.dev>",
      to: [process.env.CONTACT_EMAIL],
      replyTo: cleanEmail,
      subject: `StyledByVimal: ${cleanSubject.replace(/[\r\n]/g, " ")}`,

      html: `
        <div style="font-family: Arial, sans-serif; max-width: 650px; margin: auto; padding: 30px;">
          <h2 style="color: #8C603A;">New Contact Message</h2>

          <div style="background: #FAF6F1; padding: 20px; border-radius: 12px;">
            <p><strong>Name:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${safeEmail}</p>
            <p><strong>Subject:</strong> ${safeSubject}</p>
          </div>

          <div style="margin-top: 25px;">
            <h3>Message</h3>
            <p style="line-height: 1.7; color: #555;">
              ${safeMessage}
            </p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error("Resend Error:", error);

      return Response.json(
        {
          success: false,
          message: "Unable to send your message right now.",
        },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      message: "Your message has been sent successfully!",
    });

  } catch (error) {
    console.error("Contact API Error:", error);

    return Response.json(
      {
        success: false,
        message: "Something went wrong. Please try again.",
      },
      { status: 500 }
    );
  }
}
