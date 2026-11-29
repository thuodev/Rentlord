//

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const sendReminderEmail = async (payment) => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not set");
  }

  const from =
    process.env.RESEND_FROM_EMAIL || "Rentlord <onboarding@resend.dev>";

  const payUrl = `${process.env.APP_BASE_URL}/pay/${payment.pay_token}`;
  const amount = Number(payment.amount).toLocaleString("en-KE");
  const dueDate = new Date(payment.due_date).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  });

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: payment.tenant_email,
      subject: `Rent reminder: ${payment.month}`,
      html: `
        <p>Hi ${escapeHtml(payment.tenant_name)},</p>
        <p>Your rent of KES ${amount} for ${escapeHtml(payment.month)} is due on ${dueDate}. Please make your payment by clicking the link below:</p>
        <p><a href="${payUrl}">Pay now</a></p>`,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      `Resend error ${res.status}: ${body.message || res.statusText}`,
    );
  }
};
