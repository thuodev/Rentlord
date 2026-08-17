import axios from "axios";

const BASE_URL = "https://sandbox.safaricom.co.ke";

// Daraja access tokens expire after ~1 hour — fetch fresh each time we need one
export const getAccessToken = async () => {
  const auth = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`,
  ).toString("base64");

  const response = await axios.get(
    `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${auth}` } },
  );

  return response.data.access_token;
};

const getTimestamp = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  );
};

export const triggerStkPush = async ({ phone, amount, accountReference }) => {
  const accessToken = await getAccessToken();
  const timestamp = getTimestamp();

  const password = Buffer.from(
    `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`,
  ).toString("base64");

  const response = await axios.post(
    `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
    {
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.round(amount), // sandbox rejects decimals
      PartyA: phone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: `${process.env.APP_BASE_URL}/pay/callback`,
      AccountReference: accountReference,
      TransactionDesc: "Rent payment",
    },
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );

  return response.data; // includes CheckoutRequestID
};
