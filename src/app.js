require("dotenv").config(); // load .env into process.env

const express = require("express");
const morgan = require("morgan"); // request logger
const helmet = require("helmet"); // basic security headers
const cors = require("cors"); // Cross-Origin Resource Sharing
const rateLimit = require("express-rate-limit"); // simple rate limiter
const apicache = require("apicache"); // lightweight cache for GETs
const mongoose = require("mongoose"); // used only in debug route
const connectDB = require("./db/connect"); // our DB connection helper
const institutionRoutes = require("./routes/institutionRoutes"); // routes for /api/institutions
const errorHandler = require("./middlewares/errorHandler"); // centralized error handler

const app = express();

// -------------------- Basic middleware --------------------

// Add some basic security headers
app.use(helmet());

// Allow requests from any origin (public API).
// Be careful: in production you may want to restrict this.
app.use(cors());

// Parse incoming JSON requests
app.use(express.json());

// Log incoming requests to the console (method, url, response time)
app.use(morgan("dev"));

// -------------------- Rate limiting --------------------

// Keep a simple in-memory rate limit to prevent abuse in development.
// For production, consider a Redis-backed limiter.
const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000; // window in ms
const maxRequests = Number(process.env.RATE_LIMIT_MAX) || 100; // max requests per window

const limiter = rateLimit({
  windowMs,
  max: maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// -------------------- Simple cache for GETs --------------------

const cacheDurationSeconds = Number(process.env.CACHE_DURATION_SECONDS) || 30;
const cacheMiddleware = apicache.middleware(`${cacheDurationSeconds} seconds`);

// Mount the institutions routes under /api/institutions
// We add a small cache so repeated GETs are faster.
app.use("/api/institutions", cacheMiddleware, institutionRoutes);

// -------------------- Health & Debug endpoints --------------------

// Simple health check. Use this to verify the server is running.
app.get("/health", (req, res) => {
  res.json({ ok: true, env: process.env.NODE_ENV || "development" });
});

// Debug route: shows which database and collections this server can see.
// This is useful while developing. Remove or protect in production.
app.get("/debug/db", async (req, res) => {
  try {
    const db = mongoose.connection.db;
    if (!db) {
      return res
        .status(500)
        .json({ connected: false, message: "No DB connection yet" });
    }

    // list collections and counts for the three important collections
    const collections = await db.listCollections().toArray();
    const names = collections.map((c) => c.name);

    const counts = {};
    const expected = ["leaders", "locations", "institutions"];
    for (const name of expected) {
      if (names.includes(name)) {
        counts[name] = await db.collection(name).countDocuments();
      } else {
        counts[name] = 0;
      }
    }

    res.json({
      connected: true,
      database: db.databaseName,
      collections: names,
      counts,
    });
  } catch (err) {
    // return a helpful error message for debugging
    res.status(500).json({ error: err.message || "Failed to read DB info" });
  }
});

// -------------------- Error handler --------------------
// Put the error handler after the routes so it catches errors from them.
app.use(errorHandler);

// -------------------- Start server and connect to DB --------------------

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    // connect to MongoDB (this function comes from src/db/connect.js)
    await connectDB();

    // start listening for HTTP requests
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      // console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message || err);
    process.exit(1); // exit process with failure
  }
}

// Only start the server when this file is run directly.
// This allows tests to import the app without starting the server.
if (require.main === module) {
  startServer();
}

module.exports = app; // export app for testing or for other scripts
