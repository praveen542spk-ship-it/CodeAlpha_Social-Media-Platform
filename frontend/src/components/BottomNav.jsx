import React, { useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { getAvatarUrl } from "../services/api";
import { Home, Search, PlusSquare, Heart } from "lucide-react";

const BottomNav = ({ currentView, navigateTo }) => {
  const { currentUser } = useAuth();
  const { notifications, clearNotifications } = useSocket();
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const avatarUrl = getAvatarUrl(currentUser);
  const postFileRef = useRef(null);

  const btnCls = (active) =>
    `flex items-center justify-center p-2 transition-colors ${
      active ? "text-[#262626] dark:text-white" : "text-[#262626]/65 dark:text-white/60"
    }`;

  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    window.__pendingPostFile = file;
    if (currentView !== "feed") {
      navigateTo("feed");
    }
    window.dispatchEvent(new CustomEvent("open-create-post-with-file", { detail: file }));
  };

  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full h-14 border-t border-[var(--border-color)] bg-white dark:bg-black z-30 flex items-center justify-around px-2">
      <input
        ref={postFileRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFilePicked}
        className="hidden"
      />

      <button onClick={() => navigateTo("feed")} className={btnCls(currentView === "feed")} aria-label="Home">
        <Home size={24} strokeWidth={currentView === "feed" ? 2.5 : 1.75} />
      </button>

      <button onClick={() => navigateTo("explore")} className={btnCls(currentView === "explore")} aria-label="Search">
        <Search size={24} strokeWidth={currentView === "explore" ? 2.5 : 1.75} />
      </button>

      <button
        onClick={() => postFileRef.current?.click()}
        className={btnCls(false)}
        aria-label="Create Post or Reel"
      >
        <PlusSquare size={24} strokeWidth={1.75} />
      </button>

      <button
        onClick={() => {
          navigateTo("notifications");
          clearNotifications();
        }}
        className={`relative ${btnCls(currentView === "notifications")}`}
        aria-label="Activity"
      >
        <Heart size={24} strokeWidth={currentView === "notifications" ? 2.5 : 1.75} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1 flex h-2 w-2 rounded-full bg-[#ff3040]" />
        )}
      </button>

      <button onClick={() => navigateTo("profile")} className={btnCls(currentView === "profile")} aria-label="Profile">
        <img
          src={avatarUrl}
          alt="Profile"
          className={`h-6 w-6 rounded-full object-cover ${
            currentView === "profile"
              ? "ring-2 ring-[#262626] dark:ring-white"
              : "border border-[var(--border-color)]"
          }`}
        />
      </button>
    </nav>
  );
};

export default BottomNav;
