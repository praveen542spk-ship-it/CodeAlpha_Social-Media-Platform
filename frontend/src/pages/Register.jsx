import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, CheckCircle, XCircle, Loader, ShieldCheck } from "lucide-react";

const Register = ({ setScreen }) => {
  const { register, API_URL } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState(null);
  const [usernameMessage, setUsernameMessage] = useState("");
  const debounceTimer = useRef(null);
  const [isBlockedScreen, setIsBlockedScreen] = useState(false);

  useEffect(() => {
    const handleBlur = () => setIsBlockedScreen(true);
    const handleFocus = () => setIsBlockedScreen(false);
    const handleVisibility = () => setIsBlockedScreen(document.visibilityState !== "visible");
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus(null);
      setUsernameMessage("");
      return;
    }
    if (trimmed.length < 3) {
      setUsernameStatus("short");
      setUsernameMessage("Username must be at least 3 characters.");
      return;
    }
    setUsernameStatus("checking");
    setUsernameMessage("Checking availability...");
    debounceTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/auth/check-username?username=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        setUsernameStatus(data.available ? "available" : "taken");
        setUsernameMessage(data.message || "");
      } catch {
        setUsernameStatus(null);
        setUsernameMessage("");
      }
    }, 450);
    return () => clearTimeout(debounceTimer.current);
  }, [username, API_URL]);

  if (isBlockedScreen) {
    return (
      <div className="fixed inset-0 bg-white z-[99999] flex flex-col items-center justify-center text-center px-6">
        <ShieldCheck className="h-12 w-12 text-[#3797ef] mb-3" />
        <h2 className="text-[18px] font-semibold text-[#262626]">Screenshot Protected</h2>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !email || !password) return;
    if (usernameStatus === "taken" || usernameStatus === "short") return;
    setError("");
    setLoading(true);
    try {
      await register(username.trim(), email.trim(), password);
      setScreen("otp");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = username.trim().length >= 3 && email.trim().length > 0 && password.length >= 6 && usernameStatus !== "taken";

  return (
    <div className="min-h-screen w-screen flex flex-col justify-between bg-white dark:bg-black text-[#262626] dark:text-white px-4">
      <div className="flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-[343px] flex flex-col items-center">
          <h1 className="font-script text-[54px] leading-none mb-3 select-none">VibeShare</h1>
          <p className="text-[14px] text-[var(--text-muted)] text-center font-medium mb-8">
            Sign up to see photos and videos from your friends.
          </p>

          {error && (
            <div className="w-full mb-4 px-3.5 py-2.5 rounded-[5px] bg-[#ed4956]/10 border border-[#ed4956]/30 text-[#ed4956] text-[13px] text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="w-full space-y-3">
            <div>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
                  placeholder="Username"
                  className="w-full h-[44px] pl-3.5 pr-10 rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[14px] placeholder:text-[var(--text-muted)] outline-none focus:border-black/30 dark:focus:border-white/40"
                />
                <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  {usernameStatus === "checking" && <Loader size={15} className="animate-spin text-[#3797ef]" />}
                  {usernameStatus === "available" && <CheckCircle size={15} className="text-emerald-500" />}
                  {usernameStatus === "taken" && <XCircle size={15} className="text-[#ed4956]" />}
                  {usernameStatus === "short" && <XCircle size={15} className="text-amber-500" />}
                </span>
              </div>
              {usernameMessage && (
                <p className={`text-[11px] mt-1 pl-1 ${usernameStatus === "available" ? "text-emerald-500" : usernameStatus === "taken" ? "text-[#ed4956]" : "text-[var(--text-muted)]"}`}>
                  {usernameMessage}
                </p>
              )}
            </div>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full h-[44px] px-3.5 rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[14px] placeholder:text-[var(--text-muted)] outline-none focus:border-black/30 dark:focus:border-white/40"
            />

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full h-[44px] pl-3.5 pr-10 rounded-[5px] bg-[#fafafa] dark:bg-[#121212] border border-[var(--border-input)] text-[14px] placeholder:text-[var(--text-muted)] outline-none focus:border-black/30 dark:focus:border-white/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--text-muted)]"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || !canSubmit}
              className={`w-full h-[44px] mt-2 rounded-[5px] bg-[#3797ef] text-white font-semibold text-[14px] flex items-center justify-center transition-opacity ${
                canSubmit ? "opacity-100 hover:bg-[#1877f2]" : "opacity-50"
              }`}
            >
              {loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : "Sign up"}
            </button>

            <div className="flex items-center gap-4 my-7">
              <div className="flex-1 h-[0.5px] bg-[var(--border-color)]" />
              <span className="text-[12px] font-semibold text-[var(--text-muted)]">OR</span>
              <div className="flex-1 h-[0.5px] bg-[var(--border-color)]" />
            </div>

            <p className="text-center text-[14px] text-[var(--text-muted)]">
              Have an account?{" "}
              <button type="button" onClick={() => setScreen("login")} className="text-[#3797ef] font-medium hover:underline">
                Log in.
              </button>
            </p>
          </form>
        </div>
      </div>

      <footer className="w-full py-5 border-t border-[var(--border-color)] text-center">
        <span className="text-[12px] text-[var(--text-muted)]">VibeShare</span>
      </footer>
    </div>
  );
};

export default Register;
