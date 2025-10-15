const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();

// ✅ Middleware
app.use(cors({ origin: "http://localhost:3000", credentials: true })); // allow frontend
app.use(express.json());

// ✅ Serve static uploads folder (for resumes, etc.)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/jobs", require("./routes/jobRoutes"));
app.use("/api/candidates", require("./routes/candidateRoutes"));
app.use("/api/resumes", require("./routes/resumeRoutes"));
app.use("/api/match", require("./routes/matchRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/email", require("./routes/emailRoutes"));
app.use("/api/stream", require("./routes/streamRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/email", require("./routes/emailRoutes"));
app.use("/api/interviews", require("./routes/interviewRoutes"));
app.use("/api/settings", require("./routes/settingRoutes"));



// ✅ Test route
app.get("/api/hello", (req, res) => {
  res.json({ message: "Backend connected successfully 🚀" });
});

// ✅ 404 Handler
app.use((req, res, next) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// ✅ Global Error handler
app.use((err, req, res, next) => {
  console.error("❌ Server error:", err.stack);
  res.status(500).json({ message: "Something went wrong on the server" });
});

// ✅ Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`✅ Server running on http://localhost:${PORT}`)
);
