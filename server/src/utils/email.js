export async function sendEmail({ to, subject, html, text }) {
  const key = process.env.BREVO_API_KEY;

  if (!key) {
    console.log("\n========== EMAIL (dev mode, not sent) ==========");
    console.log(`To: ${to}\nSubject: ${subject}\n\n${text}`);
    console.log("================================================\n");
    return;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": key,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "NeoSight", email: process.env.MAIL_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!res.ok) {
    throw new Error(`Email failed (${res.status}): ${await res.text()}`);
  }
}