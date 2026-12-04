import React from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useTheme } from "../context/ThemeContext";
import { getAvatarUrl } from "../services/api";
import {
  Home, Search, Film, MessageCircle, Heart,
  Sun, Moon, Settings, LogOut
} from "lucide-react";

const Sidebar = ({ currentView, navigateTo }) => {
  const { currentUser, logout } = useAuth();
  const { notifications, clearNotifications } = useSocket();
  const { darkMode, toggleDarkMode } = useTheme();

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const avatarUrl = getAvatarUrl(currentUser);

  const navBtn = (active) =>
    `flex items-center justify-center xl:justify-start gap-4 px-3 py-3 rounded-lg text-[15px] transition-colors w-full ${
      active
        ? "font-bold text-[#262626] dark:text-[#f9f9f9]"
        : "font-normal text-[#262626]/80 dark:text-[#f9f9f9]/80 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
    }`;

  return (
    <aside className="hidden md:flex flex-col fixed left-0 top-0 h-screen w-[72px] xl:w-60 border-r border-[var(--border-color)] bg-white dark:bg-black z-30 px-2.5 xl:px-4 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <div
          onClick={() => navigateTo("feed")}
          className="px-2 xl:px-3 flex items-center justify-center xl:justify-start cursor-pointer select-none"
        >
          <span className="hidden xl:inline font-script text-[32px] leading-none text-[#262626] dark:text-white">
            VibeShare
          </span>
          <span className="xl:hidden font-script text-[28px] leading-none text-[#262626] dark:text-white">
            Vs
          </span>
        </div>

        <nav className="flex flex-col gap-1">
          <button onClick={() => navigateTo("feed")} className={navBtn(currentView === "feed")} title="Home">
            <Home size={24} strokeWidth={currentView === "feed" ? 2.5 : 1.75} />
            <span className="hidden xl:inline">Home</span>
          </button>

          <button onClick={() => navigateTo("explore")} className={navBtn(currentView === "explore")} title="Search">
            <Search size={24} strokeWidth={currentView === "explore" ? 2.5 : 1.75} />
            <span className="hidden xl:inline">Search</span>
          </button>

          <button onClick={() => navigateTo("reels")} className={navBtn(currentView === "reels")} title="Reels">
            <Film size={24} strokeWidth={currentView === "reels" ? 2.5 : 1.75} />
            <span className="hidden xl:inline">Reels</span>
          </button>

          <button onClick={() => navigateTo("chat")} className={navBtn(currentView === "chat")} title="Messages">
            <MessageCircle size={24} strokeWidth={currentView === "chat" ? 2.5 : 1.75} />
            <span className="hidden xl:inline">Messages</span>
          </button>

          <button
            onClick={() => {
              navigateTo("notifications");
              clearNotifications();
            }}
            className={`${navBtn(currentView === "notifications")} xl:justify-between relative`}
            title="Notifications"
          >
            <div className="flex items-center gap-4">
              <Heart size={24} strokeWidth={currentView === "notifications" ? 2.5 : 1.75} />
              <span className="hidden xl:inline">Notifications</span>
            </div>
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 xl:static flex h-4 min-w-[16px] xl:h-5 xl:min-w-[20px] items-center justify-center rounded-full bg-[#ff3040] px-1 text-[10px] xl:text-[11px] font-semibold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          <button onClick={() => navigateTo("profile")} className={navBtn(currentView === "profile")} title="Profile">
            <img
              src={avatarUrl}
              alt="Profile"
              className={`h-6 w-6 rounded-full object-cover ${
                currentView === "profile"
                  ? "ring-2 ring-[#262626] dark:ring-white"
                  : "border border-[var(--border-color)]"
              }`}
            />
            <span className="hidden xl:inline">Profile</span>
          </button>
        </nav>
      </div>

      <div className="flex flex-col gap-1 border-t border-[var(--border-color)] pt-3">
        <button
          onClick={toggleDarkMode}
          className="flex items-center justify-center xl:justify-start gap-4 px-3 py-2.5 rounded-lg text-[14px] text-[#262626]/80 dark:text-[#f9f9f9]/80 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] w-full"
          title={darkMode ? "Classic Light" : "Dark Theme"}
        >
          {darkMode ? <Sun size={20} strokeWidth={1.75} /> : <Moon size={20} strokeWidth={1.75} />}
          <span className="hidden xl:inline">{darkMode ? "Classic Light" : "Dark Theme"}</span>
        </button>

        <button
          onClick={() => navigateTo("settings")}
          className={`${navBtn(currentView === "settings")} py-2.5 text-[14px]`}
          title="Settings"
        >
          <Settings size={20} strokeWidth={currentView === "settings" ? 2.4 : 1.75} />
          <span className="hidden xl:inline">Settings</span>
        </button>

        <button
          onClick={logout}
          className="flex items-center justify-center xl:justify-start gap-4 px-3 py-2.5 rounded-lg text-[14px] text-[#ed4956] hover:bg-[#ed4956]/10 w-full"
          title="Log out"
        >
          <LogOut size={20} strokeWidth={1.75} />
          <span className="hidden xl:inline">Log out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
