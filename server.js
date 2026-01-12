require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");
const client = require('prom-client');

// Prometheus metrics setup
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics({ register: client.register });

const httpRequestDurationMicroseconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in microseconds',
  labelNames: ['method', 'route', 'code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});



// Correct route imports
const authRoutes = require("./routes/authRoutes");       // ✅ match file name
const adminRoutes = require("./routes/admin");           // ✅ match file name
const patientRoutes = require("./routes/patientRoutes"); // ✅ match file name
const feedbackRoutes = require("./routes/feedbackRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const publicRoutes = require('./routes/publicRoutes');
const adminCallbacksRouter = require('./routes/adminCallbacks');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Metrics middleware
app.use((req, res, next) => {
  const end = httpRequestDurationMicroseconds.startTimer();
  res.on('finish', () => {
    end({ method: req.method, route: req.url, code: res.statusCode });
  });
  next();
});



// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected successfully"))
  .catch(err => console.error("MongoDB connection error:", err));

app.use((req, res, next) => {
  console.log("REQUEST:", req.method, req.url);
  next();
});
// API routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/doctor", doctorRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin/callbacks', adminCallbacksRouter);
app.use('/api/notifications', notificationRoutes);

// Serve static assets (CSS, JS, Images)
app.use("/assets", express.static(path.join(__dirname, "assets")));
app.use(express.static(path.join(__dirname))); // Serve root files like favicon.svg

// Serve HTML pages
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/index.html", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/login.html", (req, res) => res.sendFile(path.join(__dirname, "login.html")));
app.get("/register.html", (req, res) => res.sendFile(path.join(__dirname, "register.html")));
app.get("/forgot.html", (req, res) => res.sendFile(path.join(__dirname, "forgot.html")));
app.get("/patient-dashboard.html", (req, res) => res.sendFile(path.join(__dirname, "patient-dashboard.html")));
app.get("/doctor-dashboard.html", (req, res) => res.sendFile(path.join(__dirname, "doctor-dashboard.html")));
app.get("/admin-dashboard.html", (req, res) => res.sendFile(path.join(__dirname, "admin-dashboard.html")));

// Metrics endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});


// 404 handler (must be last)
app.use((req, res) => res.status(404).send("Page not found"));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
