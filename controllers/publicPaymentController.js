import pool from "../models/db.js";
import { triggerStkPush } from "../utils/mpesa.js";
import { renderPaymentForm, renderMessagePage } from "../utils/paymentPage.js";

// helper: normalize 07XXXXXXXX or 7XXXXXXXX into 2547XXXXXXXX
const formatPhone = (phone) => {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) cleaned = "254" + cleaned.slice(1);
  if (cleaned.startsWith("7") || cleaned.startsWith("1"))
    cleaned = "254" + cleaned;
  return cleaned;
};

//

export const getPaymentPage = async (req, res) => {
  const { payToken } = req.params;

  try {
    const result = await pool.query(
      `SELECT payments.*, tenants.name AS tenant_name
             FROM payments
             JOIN tenants ON payments.tenant_id = tenants.id
             WHERE pay_token = $1`,
      [payToken],
    );

    if (result.rows.length === 0) {
      return res.status(404).send(renderMessagePage("Payment link not found."));
    }

    const payment = result.rows[0];

    if (new Date() > new Date(payment.pay_token_expires_at)) {
      return res
        .status(410)
        .send(
          renderMessagePage(
            "This payment link has expired. Please contact your landlord.",
          ),
        );
    }

    if (payment.status === "paid") {
      return res.send(
        renderMessagePage(
          `Rent for ${payment.month} has already been paid. Thank you!`,
        ),
      );
    }

    res.send(renderPaymentForm(payment));
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .send(
        renderMessagePage("Something went wrong. Please try again shortly."),
      );
  }
};

export const getPaymentStatus = async (req, res) => {
  const { payToken } = req.params;

  try {
    const result = await pool.query(
      "SELECT status FROM payments WHERE pay_token = $1",
      [payToken],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }

    res.json({ status: result.rows[0].status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to check status" });
  }
};

export const initiateStkPush = async (req, res) => {
  const { payToken } = req.params;
  const { phone } = req.body;

  let payment;
  // true while it is safe to put the payment back to 'pending'
  // (we marked it 'processing' but no push has been sent yet)
  let canRelease = false;

  try {
    const result = await pool.query(
      "SELECT * FROM payments WHERE pay_token = $1",
      [payToken],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Payment link not found" });
    }

    payment = result.rows[0];

    if (payment.status !== "pending") {
      return res.status(409).json({
        error: `Payment is already ${payment.status}, cannot start a new charge`,
      });
    }

    if (new Date() > new Date(payment.pay_token_expires_at)) {
      return res.status(410).json({ error: "This payment link has expired" });
    }

    // Claim the payment in one atomic step. Only one request can flip
    // pending -> processing, so a double tap can never send two pushes.
    const claim = await pool.query(
      "UPDATE payments SET status = 'processing' WHERE id = $1 AND status = 'pending' RETURNING id",
      [payment.id],
    );

    if (claim.rows.length === 0) {
      return res.status(409).json({
        error: "A payment is already in progress for this link",
      });
    }
    canRelease = true;

    const stkResponse = await triggerStkPush({
      phone: formatPhone(phone),
      amount: payment.amount,
      accountReference: `Rent-${payment.id}`,
    });

    // The push is live now. From here on, do not release the payment,
    // because the tenant could be about to pay.
    canRelease = false;

    await pool.query(
      "UPDATE payments SET checkout_request_id = $1 WHERE id = $2",
      [stkResponse.CheckoutRequestID, payment.id],
    );

    res.json({
      message: "STK push sent, check your phone to complete payment",
    });
  } catch (err) {
    console.error(
      "STK push failed:",
      err.response?.status,
      err.response?.data || err.message,
    );

    if (canRelease) {
      try {
        await pool.query(
          "UPDATE payments SET status = 'pending' WHERE id = $1 AND status = 'processing'",
          [payment.id],
        );
      } catch (releaseErr) {
        console.error("Could not release payment back to pending:", releaseErr);
      }
    }

    res.status(500).json({
      error: "Could not start the M-Pesa payment. Please try again.",
    });
  }
};

export const mpesaCallback = async (req, res) => {
  console.log("=== RAW DARAJA CALLBACK ===");
  console.log(JSON.stringify(req.body, null, 2));
  console.log("===========================");

  try {
    const stkCallback = req.body?.Body?.stkCallback;

    if (!stkCallback) {
      console.error("Unexpected callback shape");
      return res.json({ received: true }); // still 200 — don't make Daraja retry a malformed call
    }

    const { CheckoutRequestID, ResultCode } = stkCallback;

    if (ResultCode !== 0) {
      // payment failed/cancelled/timed out — release back to pending so tenant can retry
      await pool.query(
        "UPDATE payments SET status = 'pending' WHERE checkout_request_id = $1 AND status != 'paid'",
        [CheckoutRequestID],
      );
      console.log(
        `Payment not completed (code ${ResultCode}): ${stkCallback.ResultDesc}`,
      );
      return res.json({ received: true });
    }

    // success — pull the receipt number out of the Item array
    const items = stkCallback.CallbackMetadata?.Item || [];
    const receiptItem = items.find((i) => i.Name === "MpesaReceiptNumber");
    const mpesaReceiptNumber = receiptItem?.Value;

    const result = await pool.query(
      `UPDATE payments
             SET status = 'paid', method = 'mpesa', mpesa_receipt_number = $1, paid_at = now()
             WHERE checkout_request_id = $2 AND status != 'paid'
             RETURNING *`,
      [mpesaReceiptNumber, CheckoutRequestID],
    );

    if (result.rows.length === 0) {
      console.log(
        "Callback received for already-paid or unknown payment — ignored",
      );
    } else {
      console.log(`Payment confirmed: receipt ${mpesaReceiptNumber}`);
    }

    res.json({ received: true });
  } catch (err) {
    console.error(err);
    // still respond 200 — Daraja retries on non-200, and retrying won't fix a server bug
    res.json({ received: true });
  }
};
