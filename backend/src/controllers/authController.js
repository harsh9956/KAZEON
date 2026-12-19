import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import sendEmail from "../utils/sendEmail.js";

const hashOtp = (otp) =>
  crypto.createHash("sha256").update(String(otp)).digest("hex");

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email and password",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      likedSongs: req.user.likedSongs,
      createdAt: req.user.createdAt,
    },
  });
};

// @desc    Send 6-digit OTP to email for password reset
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please provide your email",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      // Security: same generic message
      return res.status(200).json({
        success: true,
        message: "If that email is registered, a 6-digit OTP has been sent.",
      });
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    user.resetOtpHash = hashOtp(otp);
    user.resetOtpExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 min
    await user.save({ validateBeforeSave: false });

    try {
      await sendEmail({
        to: user.email,
        subject: "KAZEON Password Reset Code",
        htmlContent: `
          <div style="font-family:Arial,sans-serif;background:#121212;color:#ffffff;padding:32px;border-radius:12px;max-width:480px;margin:auto;">
            <h1 style="letter-spacing:4px;margin:0 0 8px;">KAZEON</h1>
            <p style="color:#a7a7a7;font-size:12px;margin:0 0 24px;">Music. Feel. Freedom.</p>
            <p style="font-size:14px;">Your password reset OTP is:</p>
            <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#1ed760;margin:16px 0;">${otp}</div>
            <p style="font-size:12px;color:#a7a7a7;">This code expires in 10 minutes. If you didn't request this, ignore this email.</p>
          </div>
        `,
      });
    } catch (emailErr) {
      user.resetOtpHash = undefined;
      user.resetOtpExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return next(emailErr);
    }

    res.status(200).json({
      success: true,
      message: "If that email is registered, a 6-digit OTP has been sent.",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify OTP and reset password
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select("+resetOtpHash +resetOtpExpire");

    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpire ||
      user.resetOtpExpire < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "OTP is invalid or has expired",
      });
    }

    if (hashOtp(otp.trim()) !== user.resetOtpHash) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP",
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetOtpHash = undefined;
    user.resetOtpExpire = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successful. You can now sign in.",
    });
  } catch (error) {
    next(error);
  }
};