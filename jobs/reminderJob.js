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
            WHERE payments.due_date - current_date <= 5
            AND payments.status != 'paid'`,
    );
    console.log(`Found ${result.rows.length} payment(s) due within 5 days.`);
    for (const payment of result.rows) {
      await sendReminderEmail(payment);
      console.log(
        `Reminder sent to ${payment.tenant_email} for payment ID: ${payment.id}`,
      );
    }
  } catch (error) {
    console.error("Error occurred while checking reminders:", error);
  }
};

//runs once a day at 8:00 AM
cron.schedule("* 8 * * *", checkAndSendReminders);

export default checkAndSendReminders;
