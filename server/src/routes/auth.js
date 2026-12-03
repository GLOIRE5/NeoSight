import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import crypto from "crypto";
import { sendEmail } from "../utils/email.js";

const router = Router();

function makeToken(user) {
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email and password are required" });
    if (!emailPattern.test(email))
      return res.status(400).json({ message: "Please enter a valid email" });
    if (password.length < 8)
      return res.status(400).json({ message: "Password must be at least 8 characters" });

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists)
      return res.status(409).json({ message: "An account with this email already exists" });

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({ name, email, passwordHash });

    res.status(201).json({ token: makeToken(user), user: user.toSafeJSON() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required" });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.checkPassword(password)))
      return res.status(401).json({ message: "Wrong email or password" });

    res.json({ token: makeToken(user), user: user.toSafeJSON() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user: user.toSafeJSON() });
});

const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// POST /api/auth/forgot-password
router.post("/forgot-password", async (req, res) => {
  // Same answer whether the email exists or not, so nobody can find out who is registered
  const generic = { message: "If an account exists for this email, a reset link has been sent." };
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    if (!emailPattern.test(email))
      return res.status(400).json({ message: "Please enter a valid email" });

    const user = await User.findOne({ email });
    if (!user) return res.json(generic);

    const token = crypto.randomBytes(32).toString("hex");
    user.resetTokenHash = hashToken(token);
    user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const appUrl = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim();
    const link = `${appUrl}/reset-password?token=${token}`;

    try {
      await sendEmail({
        to: user.email,
        subject: "Reset your NeoSight password",
        text: `Hello ${user.name},\n\nClick this link to choose a new NeoSight password:\n${link}\n\nThe link expires in 1 hour. If you did not ask for this, ignore this email.`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#0f172a">
            <h2 style="color:#0f766e">NeoSight</h2>
            <p>Hello ${escapeHtml(user.name)},</p>
            <p>Click the button below to choose a new password:</p>
            <p><a href="${link}" style="display:inline-block;background:#0f766e;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Reset password</a></p>
            <p style="font-size:13px;color:#64748b">The link expires in 1 hour. If you did not ask for this, you can ignore this email.</p>
          </div>`,
      });
    } catch (err) {
      console.error(err.message);
    }

    res.json(generic);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// POST /api/auth/reset-password
router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body || {};
    if (!token) return res.status(400).json({ message: "This reset link is invalid" });
    if (!password || password.length < 8)
      return res.status(400).json({ message: "Password must be at least 8 characters" });

    const user = await User.findOne({
      resetTokenHash: hashToken(String(token)),
      resetTokenExpires: { $gt: new Date() },
    });
    if (!user)
      return res.status(400).json({ message: "This reset link is invalid or has expired. Please request a new one." });

    user.passwordHash = await User.hashPassword(password);
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();

    res.json({ message: "Your password has been changed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

export default router;