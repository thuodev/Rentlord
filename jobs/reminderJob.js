import cron from "node-cron";
import pool from "../models/db.js";
import { sendReminderEmail } from "../utils/mailer.js";

const checkAndSendReminders = async () => {
  console.log("Reminder job running:", new Date().toISOString());

  try {
    const result = await pool.query(
      `SELECT payments.*, tenants.name AS tenant_name, tenants.email AS tenant_email
         FROM payments
         JOIN tenants ON payments.tenant_id = tenants.id
        WHERE payments.status = 'pending'
          AND payments.due_date - current_date <= 5
          AND payments.pay_token_expires_at > now()
          AND tenants.email IS NOT NULL
          AND tenants.email <> ''`,
    );
    console.log(`Found ${result.rows.length} payment(s) to remind.`);

    for (const payment of result.rows) {
      try {
        await sendReminderEmail(payment);
        console.log(`Reminder sent for payment ID: ${payment.id}`);
      } catch (error) {
        console.error(
          `Reminder failed for payment ID ${payment.id}:`,
          error.message,
        );
      }
    }
  } catch (error) {
    console.error("Error occurred while checking reminders:", error);
  }
};

// once a day at 8:00 AM Nairobi time
cron.schedule("0 8 * * *", checkAndSendReminders, {
  timezone: "Africa/Nairobi",
});

export default checkAndSendReminders;
