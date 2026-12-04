import React, { useEffect, useState } from "react";
import { useSocket } from "../context/SocketContext";
import { getAvatarUrl } from "../services/api";
import { Heart, MessageCircle, UserPlus, MessageSquare, Bell, ArrowLeft } from "lucide-react";

const Notifications = ({ navigateTo }) => {
  const { notifications, clearNotifications } = useSocket();
  const [tab, setTab] = useState("you");

  useEffect(() => {
    clearNotifications();
  }, []);

  const getText = (n) => {
    switch (n.type) {
      case "like":
        return "liked your photo.";
      case "comment":
        return "commented on your post.";
      case "follow":
        return "started following you.";
      case "follow_request":
        return "requested to follow you.";
      case "message":
        return "sent you a message.";
      case "story_mention":
        return "mentioned you in their story.";
      default:
        return "interacted with your profile.";
    }
  };

  const getBadgeIcon = (type) => {
    switch (type) {
      case "like":
        return <Heart size={11} className="text-[#ed4956] fill-[#ed4956]" />;
      case "comment":
        return <MessageCircle size={11} className="text-[#3797ef] fill-[#3797ef]" />;
      case "follow":
      case "follow_request":
        return <UserPlus size={11} className="text-emerald-500" />;
      case "message":
        return <MessageSquare size={11} className="text-[#3797ef]" />;
      default:
        return <Bell size={11} className="text-[var(--text-muted)]" />;
    }
  };

  const formatTime = (dateStr) => {
    const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (mins < 60) return `${Math.max(1, mins)}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  return (
    <div className="w-full min-h-screen max-w-2xl mx-auto flex flex-col bg-[var(--bg-main)] pb-16 md:pb-6">
      <header className="sticky top-0 z-20 bg-[var(--bg-main)] border-b border-[var(--border-color)]">
        <div className="flex items-center px-3 pt-2 md:hidden">
          <button onClick={() => navigateTo("feed")} className="p-1.5">
            <ArrowLeft size={20} />
          </button>
          <span className="ml-2 text-[16px] font-semibold">Activity</span>
        </div>
        <div className="grid grid-cols-2">
          <button
            onClick={() => setTab("following")}
            className={`py-3 text-[15px] font-semibold border-b-2 ${
              tab === "following"
                ? "border-[var(--text-main)] text-[var(--text-main)]"
                : "border-transparent text-[var(--text-muted)]"
            }`}
          >
            Following
          </button>
          <button
            onClick={() => setTab("you")}
            className={`py-3 text-[15px] font-semibold border-b-2 ${
              tab === "you"
                ? "border-[var(--text-main)] text-[var(--text-main)]"
                : "border-transparent text-[var(--text-muted)]"
            }`}
          >
            You
          </button>
        </div>
      </header>

      <div className="flex flex-col">
        {notifications.length === 0 ? (
          <div className="text-center py-20 px-6 flex flex-col items-center">
            <div className="h-14 w-14 rounded-full border border-[var(--border-color)] flex items-center justify-center mb-3">
              <Heart size={24} className="text-[var(--text-muted)]" />
            </div>
            <h3 className="text-[15px] font-semibold">Activity On Your Posts</h3>
            <p className="text-[13px] text-[var(--text-muted)] mt-1 max-w-xs">
              When someone likes or comments on your posts, you’ll see it here.
            </p>
          </div>
        ) : (
          notifications.map((n, idx) => (
            <div
              key={n._id || idx}
              className={`flex items-center justify-between px-4 py-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
                !n.isRead ? "bg-[#3797ef]/[0.04]" : ""
              }`}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div
                  onClick={() => n.sender && navigateTo("profile", n.sender._id)}
                  className="relative cursor-pointer flex-shrink-0"
                >
                  <img src={getAvatarUrl(n.sender)} alt="" className="h-11 w-11 rounded-full object-cover border border-[var(--border-color)]" />
                  <span className="absolute -bottom-0.5 -right-0.5 bg-[var(--bg-main)] p-0.5 rounded-full border border-[var(--border-color)]">
                    {getBadgeIcon(n.type)}
                  </span>
                </div>

                <div className="text-[13px] leading-[17px] min-w-0 flex-1">
                  <span
                    onClick={() => n.sender && navigateTo("profile", n.sender._id)}
                    className="font-semibold mr-1 cursor-pointer hover:underline"
                  >
                    {n.sender?.username || "Someone"}
                  </span>
                  <span>{getText(n)}</span>
                  <span className="text-[var(--text-muted)] ml-1.5">{formatTime(n.createdAt)}</span>
                </div>
              </div>

              {n.post && (
                <div
                  onClick={() => navigateTo("post", n.post._id)}
                  className="h-11 w-11 ml-3 flex-shrink-0 border border-[var(--border-color)] cursor-pointer overflow-hidden"
                >
                  {n.post.mediaType === "video" ? (
                    <div className="h-full w-full bg-black text-white text-[9px] flex items-center justify-center font-semibold">VIDEO</div>
                  ) : (
                    <img src={n.post.mediaUrl} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
              )}

              {(n.type === "follow" || n.type === "follow_request") && n.sender && (
                <button
                  onClick={() => navigateTo("profile", n.sender._id)}
                  className="ml-3 px-4 h-8 rounded-[5px] bg-[#3797ef] text-white text-[13px] font-semibold flex-shrink-0"
                >
                  View
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
