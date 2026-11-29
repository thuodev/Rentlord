import express from "express";
import morgan from "morgan";
import dotenv from "dotenv";
import pool from "./models/db.js";
import authRoutes from "./routes/authRoutes.js";
import propertyRoutes from "./routes/propertyRoutes.js";
import unitRoutes from "./routes/unitRoutes.js";
import tenantRoutes from "./routes/tenantRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import "./jobs/reminderJob.js"; // Import the reminder job to start it
import publicPaymentsRoutes from "./routes/publicPaymentRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import cors from "cors";

const PORT = process.env.PORT || 3000;

dotenv.config();

const app = express();

app.use(morgan("dev"));
app.use(express.json());

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "https://rentlord.netlify.app/",
    ],
  }),
);

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/properties/:propertyId/units", unitRoutes);
app.use("/api/properties/:propertyId/units/:unitId/tenants", tenantRoutes);
app.use(
  "/api/properties/:propertyId/units/:unitId/tenants/:tenantId/payments",
  paymentRoutes,
);
app.use("/pay", publicPaymentsRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.get("/", (req, res) => {
  res.send(`Hello from Rentlord`);
});

pool.query("SELECT NOW()", (err, res) => {
  if (err) {
    console.error("DB connection failed:", err);
  } else {
    console.log("DB connected, server time:", res.rows[0].now);
  }
});
app.listen(PORT, () => {
  console.log(`server is running on port ${PORT}`);
});
