import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, ShieldCheck, ArrowLeft } from "lucide-react";

const Login = ({ setScreen }) => {
  const { login, verify2FA } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [requires2FA, setRequires2FA] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [simulatedOtp, setSimulatedOtp] = useState("");
  const [isBlockedScreen, setIsBlockedScreen] = useState(false);

  useEffect(() => {
    const handleBlur = () => setIsBlockedScreen(true);
    const handleFocus = () => setIsBlockedScreen(false);
    const handleVisibility = () => setIsBlockedScreen(document.visibilityState !== "visible");
    const handleKeyDown = (e) => {
      if (e.key === "PrintScreen" || e.keyCode === 44) {
        setIsBlockedScreen(true);
        navigator.clipboard?.writeText?.("Screenshot blocked");
        setTimeout(() => setIsBlockedScreen(false), 1500);
      }
    };
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  if (isBlockedScreen) {
    return (
      <div className="fixed inset-0 bg-white z-[99999] flex flex-col items-center justify-center text-center px-6">
        <ShieldCheck className="h-12 w-12 text-[#3797ef] mb-3" />
        <h2 className="text-[18px] font-semibold text-[#262626]">Screenshot Protected</h2>
        <p className="mt-1.5 text-[13px] text-black/55 max-w-xs">
          For your security, capturing screenshots on credential pages is blocked.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError("");
    setLoading(true);
    try {
      const res = await login(email.trim(), password);
      if (res?.requires2FA) {
        setRequires2FA(true);
        setSimulatedOtp(res.otp || "");
      }
    } catch (err) {
      setError(err.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    if (!otpCode) return;
    setError("");
    setLoading(true);
    try {
      await verify2FA(email.trim(), otpCode);
    } catch (err) {
      setError(err.message || "Invalid 2FA code.");
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = email.trim().length > 0 && password.length > 0;

  return (
    <div className="min-h-screen w-screen flex flex-col justify-between bg-white dark:bg-black text-[#262626] dark:text-white px-4">
      <div className="flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-[343px] flex flex-col items-center">
          <h1 className="font-script text-[54px] leading-none mb-10 select-none">VibeShare</h1>

          {error && (
            <div className="w-full mb-4 px-3.5 py-2.5 rounded-[5px] bg-[#ed4956]/10 border border-[#ed4956]/30 text-[#ed4956] text-[13px] text-center">
              {error}
            </div>
          )}

          {requires2FA ? (
            <form onSubmit={handleVerify2FA} className="w-full space-y-3.5">
              <div className="p-3.5 rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[13px] text-[var(--text-muted)] text-center">
                Two-Factor Authentication is enabled. Enter the 6-digit code.
              </div>
              {simulatedOtp && (
                <div className="p-3 rounded-[5px] bg-[#3797ef]/10 border border-[#3797ef]/30 text-center">
                  <span className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Demo 2FA Code</span>
                  <span className="text-lg font-mono font-bold text-[#3797ef] tracking-widest">{simulatedOtp}</span>
                </div>
              )}
              <input
                type="text"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="w-full h-[44px] text-center rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] outline-none focus:border-[#3797ef] text-lg font-mono tracking-[0.35em]"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full h-[44px] rounded-[5px] bg-[#3797ef] hover:bg-[#1877f2] text-white font-semibold text-[14px] flex items-center justify-center"
              >
                {loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : "Verify Code"}
              </button>
              <button
                type="button"
                onClick={() => { setRequires2FA(false); setOtpCode(""); setError(""); }}
                className="w-full py-2 text-[13px] font-medium text-[#3797ef] flex items-center justify-center gap-1"
              >
                <ArrowLeft size={14} /> Back to Log in
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="w-full flex flex-col">
              <div className="space-y-3">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Phone number, username or email"
                  className="w-full h-[44px] px-3.5 rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[14px] placeholder:text-[var(--text-muted)] outline-none focus:border-black/30 dark:focus:border-white/40"
                />
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full h-[44px] pl-3.5 pr-10 rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[14px] placeholder:text-[var(--text-muted)] outline-none focus:border-black/30 dark:focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end mt-4 mb-6">
                <button
                  type="button"
                  onClick={() => setScreen("forgot")}
                  className="text-[12px] font-medium text-[#3797ef] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || !canSubmit}
                className={`w-full h-[44px] rounded-[5px] bg-[#3797ef] text-white font-semibold text-[14px] flex items-center justify-center transition-opacity ${
                  canSubmit ? "opacity-100 hover:bg-[#1877f2]" : "opacity-50"
                }`}
              >
                {loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : "Log in"}
              </button>

              <div className="flex items-center gap-4 my-8">
                <div className="flex-1 h-[0.5px] bg-[var(--border-color)]" />
                <span className="text-[12px] font-semibold text-[var(--text-muted)]">OR</span>
                <div className="flex-1 h-[0.5px] bg-[var(--border-color)]" />
              </div>

              <p className="text-center text-[14px] text-[var(--text-muted)]">
                Don’t have an account?{" "}
                <button
                  type="button"
                  onClick={() => setScreen("register")}
                  className="text-[#3797ef] font-medium hover:underline"
                >
                  Sign up.
                </button>
              </p>
            </form>
          )}
        </div>
      </div>

      <footer className="w-full py-5 border-t border-[var(--border-color)] text-center">
        <span className="text-[12px] text-[var(--text-muted)]">VibeShare</span>
      </footer>
    </div>
  );
};

export default Login;
