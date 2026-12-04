import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { ArrowLeft } from "lucide-react";

const OtpVerification = ({ setScreen, email }) => {
  const { verifyOtp } = useAuth();
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!otp || !newPassword) return;
    setError("");
    setLoading(true);
    try {
      await verifyOtp(email, otp, newPassword);
      setSuccess(true);
      setTimeout(() => setScreen("login"), 1500);
    } catch (err) {
      setError(err.message || "Invalid verification code.");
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
          <h2 className="text-[16px] font-semibold mb-1.5">Enter Verification Code</h2>
          <p className="text-[13px] text-[var(--text-muted)] text-center mb-6">
            Enter the code sent to <span className="font-semibold text-[var(--text-main)]">{email}</span>.
          </p>

          {error && (
            <div className="w-full mb-4 px-3.5 py-2.5 rounded-[5px] bg-[#ed4956]/10 border border-[#ed4956]/30 text-[#ed4956] text-[13px] text-center">
              {error}
            </div>
          )}
          {success && (
            <div className="w-full mb-4 px-3.5 py-2.5 rounded-[5px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[13px] text-center">
              Success! Redirecting to login...
            </div>
          )}

          <form onSubmit={handleSubmit} className="w-full space-y-3">
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="6-digit code"
              className="w-full h-[44px] px-3.5 text-center tracking-[6px] font-mono font-semibold rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[16px] placeholder:tracking-normal placeholder:font-sans placeholder:text-[14px] placeholder:font-normal placeholder:text-[var(--text-muted)] outline-none"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="w-full h-[44px] px-3.5 rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[14px] placeholder:text-[var(--text-muted)] outline-none"
            />
            <button
              type="submit"
              disabled={loading || success}
              className="w-full h-[44px] rounded-[5px] bg-[#3797ef] hover:bg-[#1877f2] text-white font-semibold text-[14px] flex items-center justify-center"
            >
              {loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : "Reset Password"}
            </button>
          </form>
        </div>
      </div>

      <footer className="w-full py-5 border-t border-[var(--border-color)] text-center">
        <span className="text-[12px] text-[var(--text-muted)]">VibeShare</span>
      </footer>
    </div>
  );
};

export default OtpVerification;
