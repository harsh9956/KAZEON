import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Disc3 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await register(form.name, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#121212] flex items-center justify-center p-4 overflow-y-auto">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgba(30,215,96,0.18),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(124,58,237,0.22),transparent_45%)]" />

      <div className="relative w-full max-w-md rounded-2xl bg-[#181818]/90 backdrop-blur-xl border border-white/10 p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-violet-500 flex items-center justify-center mb-3 shadow-lg">
            <Disc3 className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-[0.2em]">KAZEON</h1>
          <p className="text-xs uppercase tracking-[0.25em] text-[#a7a7a7] mt-1">
            Music. Feel. Freedom.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#a7a7a7] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name"
              className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-400 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#a7a7a7] mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-400 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#a7a7a7] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="At least 6 characters"
                className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-3 pr-11 text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-400 transition"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a7a7a7] hover:text-white transition"
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-white text-black font-semibold py-3 text-sm hover:scale-[1.01] active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
          >
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-[#a7a7a7] mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-white font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;