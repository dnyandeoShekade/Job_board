const express = require("express"); //Express helps create backend servers and APIs easily.
const cors = require("cors"); //CORS allows frontend and backend to communicate.
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const jobRoutes = require("./routes/jobRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const resumeRoutes = require("./routes/resumeRoutes");
const careerIntelligenceRoutes = require("./routes/careerIntelligenceRoutes");
const openApiSpec = require("./docs/openapi");

require("dotenv").config(); //Loads secret variables from .env file.

const app = express(); //Creates Express application.
app.set("trust proxy", 1);

if (require.main === module) {
  connectDB(); //connect database
}

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Create uploads folder if it doesn't exist
const fs = require("fs");
const path = require("path");

const uploadsDir = path.join(__dirname, "uploads", "resumes");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log("✓ uploads/resumes directory created");
}

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// CORS Configuration - Strictly allows Local dev, Vercel production & project preview deployments
const allowedOrigins = [
  "http://localhost:3000",
  "https://job-board-two-blush.vercel.app",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like curl, server-to-server, mobile apps)
      if (!origin) return callback(null, true);

      const isAllowed =
        allowedOrigins.includes(origin) ||
        /^http:\/\/localhost:\d+$/.test(origin) ||
        /^https:\/\/job-board[a-z0-9-]*\.vercel\.app$/i.test(origin);

      if (isAllowed) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

// Rate Limiters
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Please wait 15 minutes." },
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "AI analysis rate limit reached. Please try again in a few minutes." },
});

app.use(express.json({ limit: "1mb" }));
app.use("/api", generalLimiter);

// Routes
app.use("/api/jobs", jobRoutes);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/resume", aiLimiter, resumeRoutes);
app.use("/api/career-intelligence", aiLimiter, careerIntelligenceRoutes);

// Health check and root route
app.get("/", (req, res) => {
  res.send("job portal Backend Running");
});

app.get("/api-docs.json", (req, res) => {
  res.json(openApiSpec);
});

app.get("/health", (req, res) => {
  const dbStatus =
    mongoose.connection.readyState === 1
      ? "Connected"
      : mongoose.connection.readyState === 2
      ? "Connecting"
      : "Disconnected";

  res.json({
    status: "ok",
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
