import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const config = process.env.DATABASE_URL
  ? {
      // Neon (or any hosted Postgres). The string already ends in sslmode=require
      connectionString: process.env.DATABASE_URL,
      max: 5,
      connectionTimeoutMillis: 15000, // the first query after an idle spell can wait for Neon to wake
    }
  : {
      user: process.env.DB_USER,
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT,
    };

const pool = new Pool(config);

// Neon pauses an idle database and drops its connections. Without a listener,
// that "error" event on an idle connection would crash the whole server.
pool.on("error", (err) => {
  console.error("Idle database connection error:", err.message);
});

export default pool;
