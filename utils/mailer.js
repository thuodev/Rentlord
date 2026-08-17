import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendReminderEmail = async (payment) => {
  const payUrl = `${process.env.APP_BASE_URL}/pay/${payment.pay_token}`;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: payment.tenant_email,
    subject: `Rent reminder: ${payment.month}`,
    html: `
    <p>Hi ${payment.tenant_name},</p>
    <p>Your rent of KES ${payment.amount} for ${payment.month} is due on ${payment.due_date}. Please make your payment by clicking the link below:</p>
    <p><a href="${payUrl}">Pay Now</a></p>`,
  });
};
