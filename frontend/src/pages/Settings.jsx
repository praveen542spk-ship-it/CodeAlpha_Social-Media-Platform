import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { apiRequest } from "../services/api";
import { ArrowLeft, Lock, ShieldCheck, Monitor, Sun, Moon, LogOut } from "lucide-react";

const Settings = ({ navigateTo }) => {
  const { currentUser, token, togglePrivacy, refreshCurrentUser, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const data = await apiRequest("/users/sessions", { token });
      setSessions(Array.isArray(data) ? data : []);
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleToggle2FA = async () => {
    try {
      await apiRequest("/users/settings/2fa/toggle", {
        method: "POST",
        token,
        body: { enabled: !currentUser?.is2FAEnabled },
      });
      await refreshCurrentUser();
    } catch {}
  };

  const handleRevoke = async (sessionId) => {
    try {
      await apiRequest("/users/sessions/revoke", {
        method: "POST",
        token,
        body: { sessionId },
      });
      loadSessions();
    } catch {}
  };

  return (
    <div className="w-full min-h-screen max-w-2xl mx-auto flex flex-col bg-[var(--bg-main)] pb-20 md:pb-8">
      <header className="flex items-center gap-3 h-12 px-4 border-b border-[var(--border-color)]">
        <button onClick={() => navigateTo("profile")} className="p-1 hover:opacity-70" aria-label="Back">
          <ArrowLeft size={21} />
        </button>
        <h2 className="text-[16px] font-semibold">Settings</h2>
      </header>

      <div className="divide-y divide-[var(--border-color)]">
        {/* Privacy */}
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Lock size={20} />
            <div>
              <p className="text-[14px] font-medium">Private Account</p>
              <p className="text-[12px] text-[var(--text-muted)]">Only followers can see your posts</p>
            </div>
          </div>
          <button
            onClick={togglePrivacy}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${currentUser?.isPrivate ? "bg-[#3797ef]" : "bg-black/20 dark:bg-white/20"}`}
          >
            <div className={`h-5 w-5 rounded-full bg-white transition-transform ${currentUser?.isPrivate ? "translate-x-5" : ""}`} />
          </button>
        </div>

        {/* 2FA */}
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck size={20} />
            <div>
              <p className="text-[14px] font-medium">Two-Factor Authentication (2FA)</p>
              <p className="text-[12px] text-[var(--text-muted)]">Require OTP verification on login</p>
            </div>
          </div>
          <button
            onClick={handleToggle2FA}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${currentUser?.is2FAEnabled ? "bg-[#3797ef]" : "bg-black/20 dark:bg-white/20"}`}
          >
            <div className={`h-5 w-5 rounded-full bg-white transition-transform ${currentUser?.is2FAEnabled ? "translate-x-5" : ""}`} />
          </button>
        </div>

        {/* Theme */}
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            {darkMode ? <Moon size={20} /> : <Sun size={20} />}
            <div>
              <p className="text-[14px] font-medium">Theme</p>
              <p className="text-[12px] text-[var(--text-muted)]">{darkMode ? "Dark Theme (#000000)" : "Classic Light (#FFFFFF)"}</p>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className="px-3.5 py-1.5 rounded-[6px] border border-[var(--border-input)] text-[13px] font-semibold hover:bg-black/5 dark:hover:bg-white/5"
          >
            Switch
          </button>
        </div>

        {/* Active Sessions */}
        <div className="px-4 py-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <Monitor size={19} />
            <h3 className="text-[14px] font-semibold">Login Activity</h3>
          </div>
          {loadingSessions ? (
            <p className="text-[12px] text-[var(--text-muted)]">Loading active sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-[12px] text-[var(--text-muted)]">No active sessions recorded.</p>
          ) : (
            <div className="space-y-2">
              {sessions.map((s) => (
                <div key={s._id} className="flex items-center justify-between p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)]">
                  <div>
                    <p className="text-[13px] font-semibold">{s.device || "Web Browser"}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{s.ip || "Unknown IP"}</p>
                  </div>
                  {s.isCurrent ? (
                    <span className="text-[11px] font-semibold text-emerald-500">Active now</span>
                  ) : (
                    <button
                      onClick={() => handleRevoke(s._id)}
                      className="text-[12px] font-semibold text-[#ed4956] hover:underline"
                    >
                      Log out
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Log out */}
        <div className="px-4 py-4">
          <button
            onClick={logout}
            className="flex items-center gap-2.5 text-[14px] font-semibold text-[#ed4956] hover:opacity-80"
          >
            <LogOut size={18} /> Log out
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
