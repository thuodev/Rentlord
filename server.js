import express from "express";
import morgan from "morgan";
import dotenv from "dotenv";
import pool from "./models/db.js";
import authRoutes from "./routes/authRoutes.js";

const PORT = process.env.PORT || 3000;

dotenv.config();

const app = express();

app.use(morgan("dev"));
app.use(express.json());
app.use("/api/auth", authRoutes);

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
