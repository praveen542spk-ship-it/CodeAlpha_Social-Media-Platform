import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { apiRequest, getAvatarUrl } from "../services/api";
import { X, Search, Copy, Check, Send } from "lucide-react";

const ShareModal = ({ isOpen, onClose, postId, onShareCountUpdate }) => {
  const { currentUser, token } = useAuth();
  const { socket } = useSocket();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [copied, setCopied] = useState(false);
  const [sentIds, setSentIds] = useState(new Set());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setSentIds(new Set());
      return;
    }
    loadUsers("");
  }, [isOpen]);

  const loadUsers = async (q) => {
    setLoading(true);
    try {
      const data = await apiRequest(`/users/search?q=${encodeURIComponent(q)}`, { token });
      setUsers((data || []).filter((u) => u._id !== currentUser?._id));
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/posts/${postId}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleSend = async (user) => {
    if (sentIds.has(user._id)) return;
    const postUrl = `${window.location.origin}/posts/${postId}`;
    socket?.emit("send-message", {
      senderId: currentUser?._id,
      recipientId: user._id,
      text: postUrl,
    });
    setSentIds((prev) => new Set(prev).add(user._id));
    try {
      const data = await apiRequest(`/posts/share/${postId}`, { method: "PUT", token });
      if (onShareCountUpdate && data?.sharesCount !== undefined) {
        onShareCountUpdate(data.sharesCount);
      }
      socket?.emit("post-update", { postId, type: "share", sharesCount: data?.sharesCount });
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/75" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#121212] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between h-12 px-4 border-b border-[var(--border-color)]">
          <div className="w-6" />
          <h3 className="text-[15px] font-semibold">Share</h3>
          <button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                loadUsers(e.target.value);
              }}
              placeholder="Search"
              className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-[var(--bg-search)] text-[13px] outline-none"
            />
          </div>

          <div className="max-h-60 overflow-y-auto space-y-1">
            {loading ? (
              <p className="text-center py-6 text-[12px] text-[var(--text-muted)]">Loading...</p>
            ) : users.length === 0 ? (
              <p className="text-center py-6 text-[12px] text-[var(--text-muted)]">No users found</p>
            ) : (
              users.map((u) => {
                const isSent = sentIds.has(u._id);
                return (
                  <div key={u._id} className="flex items-center justify-between py-2 px-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={getAvatarUrl(u)} alt={u.username} className="h-10 w-10 rounded-full object-cover border border-[var(--border-color)]" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold truncate">{u.username}</p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">{u.bio || "Instagram user"}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleSend(u)}
                      disabled={isSent}
                      className={`px-4 h-8 rounded-[6px] text-[12px] font-semibold flex items-center gap-1.5 ${
                        isSent
                          ? "bg-black/10 dark:bg-white/10 text-[var(--text-muted)]"
                          : "bg-[#3797ef] hover:bg-[#1877f2] text-white"
                      }`}
                    >
                      {isSent ? <><Check size={12} /> Sent</> : <><Send size={12} /> Send</>}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <button
            onClick={handleCopy}
            className="w-full h-10 rounded-lg border border-[var(--border-color)] flex items-center justify-center gap-2 text-[13px] font-semibold hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
          >
            {copied ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}
            <span>{copied ? "Link Copied" : "Copy Link"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
