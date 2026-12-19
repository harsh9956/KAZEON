import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Disc3, CheckCircle2 } from "lucide-react";
import api from "../api/axios";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: send OTP, 2: verify & reset
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMsg({ type: "success", text: data.message });
      setStep(2);
    } catch (err) {
      setMsg({
        type: "error",
        text: err.response?.data?.message || "Failed to send OTP.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    setLoading(true);
    try {
      const { data } = await api.post("/auth/reset-password", {
        email,
        otp,
        newPassword,
      });
      setMsg({ type: "success", text: data.message });
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setMsg({
        type: "error",
        text: err.response?.data?.message || "Reset failed.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#121212] flex items-center justify-center p-4 overflow-y-auto">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.22),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(30,215,96,0.14),transparent_45%)]" />

      <div className="relative w-full max-w-md rounded-2xl bg-[#181818]/90 backdrop-blur-xl border border-white/10 p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-500 to-emerald-400 flex items-center justify-center mb-3">
            <Disc3 className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold">Reset Password</h1>
          <p className="text-xs text-[#a7a7a7] mt-1">
            {step === 1
              ? "Enter your email to receive a 6-digit OTP."
              : "Check your email inbox and enter the OTP."}
          </p>
        </div>

        {msg.text && (
          <div
            className={`mb-4 rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
              msg.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-red-500/10 border-red-500/30 text-red-300"
            }`}
          >
            {msg.type === "success" && <CheckCircle2 size={16} />}
            {msg.text}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-white text-black font-semibold py-3 text-sm disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-3 text-sm tracking-widest text-center focus:outline-none focus:border-emerald-400"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-emerald-400 text-black font-semibold py-3 text-sm disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-white/40 mt-6">
          <Link to="/login" className="hover:text-white/70">
            ← Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;