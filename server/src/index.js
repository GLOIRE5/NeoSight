import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import patientRoutes from "./routes/patients.js";
import examRoutes from "./routes/exams.js"; import exportRoutes from "./routes/export.js";

const app = express();

app.use(cors({ origin: (process.env.CLIENT_URL || "").split(",").map((s) => s.trim()) }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok", app: "NeoSight" }));
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/exams", examRoutes); app.use("/api/export", exportRoutes);

app.use("/api", (req, res) => res.status(404).json({ message: "Route not found" }));

const PORT = process.env.PORT || 5000;

connectDB(process.env.MONGO_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`NeoSight API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to start:", err.message);
    process.exit(1);
  });