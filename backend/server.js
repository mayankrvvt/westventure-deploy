import "dotenv/config";

import {adminAccounts} from "./services/adminAccounts.js";
import AdminCredential from "./models/AdminCredential.js";
import {fileURLToPath} from "node:url";
import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";

import jobsRouter from "./routes/jobs.js";
import leadsRouter from "./routes/leads.js";
import contactRouter from "./routes/contact.js";
import authRouter from "./routes/auth.js";
import clientPortalRouter from "./routes/clientPortal.js";
import adminPortalRouter from "./routes/adminPortal.js";
import { startAccessReminders } from "./services/accessReminders.js";
import { verifyPassword } from "./services/passwords.js";

const app = express();

const PORT = Number(process.env.PORT) || 5050;
const hops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isSafeInteger(hops) || hops < 0) throw new Error("Invalid TRUST_PROXY_HOPS");
app.set("trust proxy", hops);
app.use("/api", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Please try again later." },
});

/*
|--------------------------------------------------------------------------
| CORS
|--------------------------------------------------------------------------
*/

const allowedOrigins = [


  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter(Boolean),
];

function isAllowedOrigin(origin) {
  // Requests from curl/Postman may not contain an Origin header.
  if (!origin) {
    return true;
  }

  const normalizedOrigin = origin
    .trim()
    .replace(/\/$/, "");

  // Allow configured origins from CLIENT_URL.
  if (
    allowedOrigins.includes(normalizedOrigin)
  ) {
    return true;
  }

  // Allow localhost during development.
  if (
    process.env.NODE_ENV !== "production"
  ) {
    try {
      const url = new URL(normalizedOrigin);

      if (
        url.hostname === "localhost" ||
        url.hostname === "127.0.0.1"
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

/*
|--------------------------------------------------------------------------
| CORS Middleware
|--------------------------------------------------------------------------
*/

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      console.error(
        "Blocked CORS origin:",
        origin
      );

      return callback(null, false);
    },

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],

    credentials: true,

    optionsSuccessStatus: 204,
  })
);

/*
|--------------------------------------------------------------------------
| BODY PARSER
|--------------------------------------------------------------------------
*/

app.use(
  express.json({
    limit: "1mb",
  })
);

/*
|--------------------------------------------------------------------------
| HEALTH CHECK
|--------------------------------------------------------------------------
*/

app.get("/api/health", async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) throw new Error("Disconnected");
    await mongoose.connection.db.command({ping:1}, {timeoutMS:3000});
    return res.json({status:"OK",database:"connected"});
  } catch {
    return res.status(503).json({status:"unavailable",database:"unavailable"});
  }
});

/*
|--------------------------------------------------------------------------
| ADMIN LOGIN
|--------------------------------------------------------------------------
*/

app.post("/api/admin/login", adminLoginLimiter, (req, res) => {
  const login = async () => {
    const { email, password } = req.body || {};

    const accounts=adminAccounts();
    if (!accounts.size || !process.env.JWT_SECRET)
      return res.status(503).json({message:"Admin authentication is not configured."});
    const address=String(email || "").trim().toLowerCase();
    const admin=accounts.has(address) ? await AdminCredential.findById(address) : null;
    if (!accounts.has(address) || typeof password!=="string" || password.length>128 ||
        !(await verifyPassword(password,admin?.passwordHash || accounts.get(address)))) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      {
        role: "admin", version: admin?.sessionVersion || 0,
        email: address,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "8h",
      }
    );

    return res.status(200).json({
      token,
    });
  };
  login().catch((error) => {
    console.error("Admin login error:", error);
    return res.status(500).json({ message: "Unable to process admin login." });
  });
});

/*
|--------------------------------------------------------------------------
| API ROUTES
|--------------------------------------------------------------------------
*/

app.use("/api/jobs", jobsRouter);

app.use("/api/leads", leadsRouter);

app.use("/api/contact", contactRouter);

app.use("/api/auth", authRouter);
app.use("/api/client", clientPortalRouter);
app.use("/api/admin/portal", adminPortalRouter);

// Optional single-origin deployment. Only serve the compiled public files.
if (process.env.SERVE_FRONTEND === "true") {
  const root = fileURLToPath(new URL("../dist/",import.meta.url));
  app.use(express.static(root));
  app.get(/^\/(?!api(?:\/|$))[^.]*$/, (_req,res) => res.sendFile("index.html",{root}));
}

/*
|--------------------------------------------------------------------------
| API 404 HANDLER
|--------------------------------------------------------------------------
*/

app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({
      message: "API route not found.",
      method: req.method,
      path: req.path,
    });
  }

  next();
});

/*
|--------------------------------------------------------------------------
| GLOBAL ERROR HANDLER
|--------------------------------------------------------------------------
*/

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const status = Number(error.status || error.statusCode);
  if (status >= 400 && status < 500) {
    return res.status(status).json({
      message:
        status === 413
          ? "Request payload is too large."
          : "Invalid request.",
    });
  }

  console.error("Server error:", error);

  return res.status(500).json({
    message: "Internal server error.",
  });
});

/*
|--------------------------------------------------------------------------
| START SERVER
|--------------------------------------------------------------------------
*/

async function start() {
  if (!process.env.MONGODB_URI) {
    console.error(
      "MONGODB_URI is missing."
    );

    process.exit(1);
  }

  try {
    /*
    |--------------------------------------------------------------------------
    | MongoDB
    |--------------------------------------------------------------------------
    */

    await mongoose.connect(
      process.env.MONGODB_URI
    );

    console.log(
      `MongoDB connected: ${mongoose.connection.host}`
    );

    /*
    |--------------------------------------------------------------------------
    | Express
    |--------------------------------------------------------------------------
    |
    | 0.0.0.0 is required for Render.
    | Render provides the PORT environment variable.
    |
    */

    const server = app.listen(
      PORT,
      "0.0.0.0",
      () => {
        startAccessReminders();
        console.log(
          `West Ventures API running on port ${PORT}`
        );

        console.log(
          `Environment: ${
            process.env.NODE_ENV ||
            "development"
          }`
        );
      }
    );

    /*
    |--------------------------------------------------------------------------
    | SERVER ERROR
    |--------------------------------------------------------------------------
    */

    server.on("error", (error) => {
      if (error.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} is already in use.`
        );

        console.error(
          `Run: lsof -i :${PORT}`
        );

        process.exit(1);
      }

      console.error(
        "Backend server error:",
        error
      );

      process.exit(1);
    });
  } catch (error) {
    console.error(
      "Failed to start backend:",
      error
    );

    process.exit(1);
  }
}

start();