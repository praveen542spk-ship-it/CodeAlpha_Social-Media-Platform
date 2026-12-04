import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { apiRequest, getAvatarUrl } from "../services/api";
import { X, Send, Trash2, Heart, ChevronLeft, ChevronRight, Eye } from "lucide-react";

const StoryViewer = ({ group, initialIndex = 0, onClose, onDeleted }) => {
  const { currentUser, token } = useAuth();
  const { socket } = useSocket();
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState("");
  const [liked, setLiked] = useState(false);

  const stories = group?.stories || [];
  const currentStory = stories[index];

  useEffect(() => {
    if (!currentStory) return;
    setProgress(0);
    setLiked(false);

    // Record story view
    apiRequest(`/stories/view/${currentStory._id}`, { method: "PUT", token }).catch(() => {});

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (index < stories.length - 1) {
            setIndex((i) => i + 1);
          } else {
            onClose();
          }
          return 0;
        }
        return prev + 2;
      });
    }, 100);

    return () => clearInterval(timer);
  }, [index, currentStory?._id]);

  if (!group || !currentStory) return null;

  const isOwner = String(group.user?._id) === String(currentUser?._id);

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!replyText.trim() || isOwner) return;
    socket?.emit("send-message", {
      senderId: currentUser?._id,
      recipientId: group.user._id,
      text: `Replied to your story: ${replyText.trim()}`,
    });
    setReplyText("");
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this story?")) return;
    try {
      await apiRequest(`/stories/${currentStory._id}`, { method: "DELETE", token });
      onDeleted?.();
      onClose();
    } catch (err) {
      alert(err.message || "Failed to delete story.");
    }
  };

  const timeAgo = () => {
    const hrs = Math.floor((Date.now() - new Date(currentStory.createdAt).getTime()) / 3600000);
    if (hrs < 1) return "now";
    return `${hrs}h`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center select-none">
      {/* Centered 9:16 Story Frame matching Figma 0:543 */}
      <div className="relative w-full max-w-[400px] h-full md:h-[90vh] md:max-h-[780px] bg-black md:rounded-[8px] overflow-hidden flex flex-col justify-between">
        {/* Top Segmented Progress Bars + Header */}
        <div className="absolute top-0 left-0 right-0 z-20 p-3 bg-gradient-to-b from-black/70 to-transparent">
          <div className="flex gap-1 mb-3">
            {stories.map((st, i) => (
              <div key={st._id || i} className="flex-1 h-[2px] bg-white/35 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white transition-all duration-100"
                  style={{ width: i < index ? "100%" : i === index ? `${progress}%` : "0%" }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src={getAvatarUrl(group.user)} alt="" className="h-8 w-8 rounded-full object-cover border border-white/20" />
              <span className="text-[13px] font-semibold text-white">{group.user?.username}</span>
              <span className="text-[12px] text-white/55">{timeAgo()}</span>
            </div>
            <div className="flex items-center gap-2">
              {isOwner && (
                <button onClick={handleDelete} className="p-1.5 text-white/80 hover:text-[#ed4956]" title="Delete Story">
                  <Trash2 size={18} />
                </button>
              )}
              <button onClick={onClose} className="p-1.5 text-white hover:opacity-75" aria-label="Close">
                <X size={22} />
              </button>
            </div>
          </div>
        </div>

        {/* Media Display + Tap Zones */}
        <div className="relative flex-1 flex items-center justify-center bg-black">
          {currentStory.mediaType === "video" ? (
            <video src={currentStory.mediaUrl} className="w-full h-full object-cover" autoPlay playsInline loop muted />
          ) : currentStory.mediaUrl ? (
            <img src={currentStory.mediaUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8 bg-gradient-to-b from-[#1a1a1a] to-black text-white text-center text-xl font-semibold">
              {currentStory.caption}
            </div>
          )}

          {/* Left / Right tap zones */}
          <button
            type="button"
            onClick={() => index > 0 && setIndex(index - 1)}
            className="absolute inset-y-16 left-0 w-1/3 z-10 flex items-center justify-start pl-2 opacity-0 hover:opacity-100"
            aria-label="Previous story"
          >
            {index > 0 && <ChevronLeft size={28} className="text-white drop-shadow" />}
          </button>
          <button
            type="button"
            onClick={() => (index < stories.length - 1 ? setIndex(index + 1) : onClose())}
            className="absolute inset-y-16 right-0 w-2/3 z-10 flex items-center justify-end pr-2 opacity-0 hover:opacity-100"
            aria-label="Next story"
          >
            <ChevronRight size={28} className="text-white drop-shadow" />
          </button>
        </div>

        {/* Bottom Chat Bar matching Figma 0:561 */}
        <div className="relative z-20 p-3 bg-gradient-to-t from-black/80 to-transparent">
          {isOwner ? (
            <div className="flex items-center gap-2 text-white/85 text-[12px] py-2 px-1">
              <Eye size={16} />
              <span>Seen by {currentStory.viewers?.length || 0} people</span>
            </div>
          ) : (
            <form onSubmit={handleSendReply} className="flex items-center gap-3">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Send Message"
                className="flex-1 h-[42px] px-4 rounded-full bg-transparent border border-white/40 text-[14px] text-white placeholder:text-white/75 outline-none"
              />
              <button
                type="button"
                onClick={() => setLiked(!liked)}
                className="text-white hover:scale-110 transition-transform"
                aria-label="React"
              >
                <Heart size={22} className={liked ? "fill-[#ed4956] text-[#ed4956]" : ""} />
              </button>
              <button type="submit" className="text-white hover:opacity-75" aria-label="Send">
                <Send size={21} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default StoryViewer;
