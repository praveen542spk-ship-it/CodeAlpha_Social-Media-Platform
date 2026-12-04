import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { ArrowLeft } from "lucide-react";

const ForgotPassword = ({ setScreen, setEmail }) => {
  const { forgotPassword } = useAuth();
  const [emailInput, setEmailInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const data = await forgotPassword(emailInput.trim());
      setEmail(emailInput.trim());
      setSuccessMsg(`Reset code generated: ${data.otp}`);
      setTimeout(() => setScreen("otp"), 1500);
    } catch (err) {
      setError(err.message || "Failed to send reset code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col justify-between bg-white dark:bg-black text-[#262626] dark:text-white px-4">
      <div className="p-4">
        <button onClick={() => setScreen("login")} className="p-2 hover:opacity-70">
          <ArrowLeft size={22} />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center pb-16">
        <div className="w-full max-w-[343px] flex flex-col items-center">
          <h1 className="font-script text-[48px] leading-none mb-4 select-none">VibeShare</h1>
          <h2 className="text-[16px] font-semibold mb-2">Trouble logging in?</h2>
          <p className="text-[13px] text-[var(--text-muted)] text-center mb-6 leading-relaxed">
            Enter your email and we’ll send you a code to get back into your account.
          </p>

          {error && (
            <div className="w-full mb-4 px-3.5 py-2.5 rounded-[5px] bg-[#ed4956]/10 border border-[#ed4956]/30 text-[#ed4956] text-[13px] text-center">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="w-full mb-4 px-3.5 py-2.5 rounded-[5px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[13px] text-center">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="w-full space-y-4">
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Email address"
              className="w-full h-[44px] px-3.5 rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[14px] placeholder:text-[var(--text-muted)] outline-none"
            />
            <button
              type="submit"
              disabled={loading || !emailInput.trim()}
              className={`w-full h-[44px] rounded-[5px] bg-[#3797ef] text-white font-semibold text-[14px] flex items-center justify-center ${
                emailInput.trim() ? "opacity-100 hover:bg-[#1877f2]" : "opacity-50"
              }`}
            >
              {loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : "Send Reset Code"}
            </button>
          </form>

          <div className="flex items-center gap-4 w-full my-8">
            <div className="flex-1 h-[0.5px] bg-[var(--border-color)]" />
            <span className="text-[12px] font-semibold text-[var(--text-muted)]">OR</span>
            <div className="flex-1 h-[0.5px] bg-[var(--border-color)]" />
          </div>

          <button onClick={() => setScreen("login")} className="text-[14px] font-medium text-[#3797ef] hover:underline">
            Back to Log in
          </button>
        </div>
      </div>

      <footer className="w-full py-5 border-t border-[var(--border-color)] text-center">
        <span className="text-[12px] text-[var(--text-muted)]">VibeShare</span>
      </footer>
    </div>
  );
};

export default ForgotPassword;
