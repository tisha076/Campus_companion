
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load local backend environment variables
dotenv.config({
  path: path.resolve(__dirname, "../.env"),
  override: true,
});

// Find the CA certificate
const caPath = path.resolve(__dirname, "../certs/ca.pem");

const caCertificate =
  process.env.DB_CA_CERT?.replace(/\\n/g, "\n") ||
  (fs.existsSync(caPath)
    ? fs.readFileSync(caPath, "utf8")
    : undefined);

// Configure TLS
const sslConfig =
  process.env.DB_SSL === "true"
    ? {
        ...(caCertificate ? { ca: caCertificate } : {}),
        rejectUnauthorized: true,
      }
    : undefined;

// Create MySQL connection pool
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: sslConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default db;
