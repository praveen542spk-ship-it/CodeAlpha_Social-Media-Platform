import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { apiRequest, getAvatarUrl } from "../services/api";
import ShareModal from "./ShareModal";
import { X, Heart, MessageCircle, Send, Bookmark, Trash2, BadgeCheck } from "lucide-react";

const PostDetailModal = ({ postId, onClose, navigateTo }) => {
  const { currentUser, token, refreshCurrentUser } = useAuth();
  const { socket, pushRESTNotification } = useSocket();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [showShare, setShowShare] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        apiRequest(`/posts/${postId}`, { token }),
        apiRequest(`/posts/comments/${postId}`),
      ]);
      setPost(p);
      setComments(c || []);
    } catch {
      onClose();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (postId) loadData();
  }, [postId]);

  if (!postId) return null;

  const isLiked = post?.likes?.includes(currentUser?._id);
  const isSaved = currentUser?.savedPosts?.includes(post?._id);
  const isOwner = String(post?.user?._id) === String(currentUser?._id);

  const handleLike = async () => {
    if (!post) return;
    try {
      const data = await apiRequest(`/posts/like/${post._id}`, { method: "PUT", token });
      setPost((prev) => ({ ...prev, likes: data.likes }));
      socket?.emit("post-update", { postId: post._id, type: "like", likes: data.likes });
      if (!isLiked && post.user?._id !== currentUser?._id) {
        pushRESTNotification(post.user._id, {
          type: "like",
          sender: { _id: currentUser._id, username: currentUser.username, profilePic: currentUser.profilePic },
          post: { _id: post._id, mediaUrl: post.mediaUrl, mediaType: post.mediaType },
          createdAt: new Date().toISOString(),
        });
      }
    } catch {}
  };

  const handleSave = async () => {
    if (!post) return;
    try {
      await apiRequest(`/users/save/${post._id}`, { method: "PUT", token });
      await refreshCurrentUser();
    } catch {}
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !post) return;
    try {
      const created = await apiRequest(`/posts/comment/${post._id}`, {
        method: "POST",
        token,
        body: { text: commentText.trim() },
      });
      setComments((prev) => [...prev, created]);
      setCommentText("");
      socket?.emit("post-update", { postId: post._id, type: "comment" });
    } catch {}
  };

  const handleDelete = async () => {
    if (!post || !window.confirm("Delete this post?")) return;
    try {
      await apiRequest(`/posts/${post._id}`, { method: "DELETE", token });
      socket?.emit("post-update", { postId: post._id, type: "delete" });
      onClose();
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 md:p-6 bg-black/80" onClick={onClose}>
      <button onClick={onClose} className="fixed top-4 right-4 text-white p-2 hover:opacity-75 z-50" aria-label="Close">
        <X size={24} />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white dark:bg-black border border-[var(--border-color)] rounded-lg overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
      >
        {loading || !post ? (
          <div className="w-full py-24 flex items-center justify-center">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#3797ef] border-t-transparent" />
          </div>
        ) : (
          <>
            {/* Media Pane */}
            <div className="md:w-3/5 bg-black flex items-center justify-center max-h-[45vh] md:max-h-[90vh]">
              {post.mediaType === "video" ? (
                <video src={post.mediaUrl} controls playsInline autoPlay loop className="w-full h-full object-contain max-h-[45vh] md:max-h-[85vh]" />
              ) : post.mediaUrl ? (
                <img src={post.mediaUrl} alt="" className="w-full h-full object-contain max-h-[45vh] md:max-h-[85vh]" />
              ) : (
                <div className="p-8 text-white text-center text-base">{post.caption}</div>
              )}
            </div>

            {/* Info & Comments Pane */}
            <div className="md:w-2/5 flex flex-col border-t md:border-t-0 md:border-l border-[var(--border-color)] max-h-[45vh] md:max-h-[90vh]">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
                <div
                  className="flex items-center gap-2.5 cursor-pointer"
                  onClick={() => {
                    onClose();
                    navigateTo("profile", post.user?._id);
                  }}
                >
                  <img src={getAvatarUrl(post.user)} alt="" className="h-8 w-8 rounded-full object-cover" />
                  <span className="text-[13px] font-semibold flex items-center gap-1">
                    {post.user?.username}
                    {post.user?.isVerified && <BadgeCheck size={13} className="text-[#3897f0]" />}
                  </span>
                </div>
                {isOwner && (
                  <button onClick={handleDelete} className="text-[#ed4956] p-1 hover:opacity-75" title="Delete post">
                    <Trash2 size={17} />
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {post.caption && (
                  <div className="text-[13px] leading-[18px]">
                    <span className="font-semibold mr-1.5">{post.user?.username}</span>
                    {post.caption}
                  </div>
                )}
                {comments.length === 0 ? (
                  <p className="text-[12px] text-[var(--text-muted)] py-4 text-center">No comments yet.</p>
                ) : (
                  comments.map((c) => (
                    <div key={c._id} className="flex items-start gap-2.5 text-[13px]">
                      <img src={getAvatarUrl(c.user)} alt="" className="h-7 w-7 rounded-full object-cover flex-shrink-0" />
                      <div>
                        <span className="font-semibold mr-1.5">{c.user?.username}</span>
                        <span>{c.text}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-[var(--border-color)] px-4 py-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button onClick={handleLike} className="hover:opacity-70">
                      <Heart size={22} className={isLiked ? "fill-[#ed4956] text-[#ed4956]" : ""} />
                    </button>
                    <button onClick={() => {}} className="hover:opacity-70">
                      <MessageCircle size={22} />
                    </button>
                    <button onClick={() => setShowShare(true)} className="hover:opacity-70">
                      <Send size={20} />
                    </button>
                  </div>
                  <button onClick={handleSave} className="hover:opacity-70">
                    <Bookmark size={21} className={isSaved ? "fill-current" : ""} />
                  </button>
                </div>
                <p className="text-[13px] font-semibold">{post.likes?.length || 0} likes</p>
              </div>

              <form onSubmit={handleComment} className="border-t border-[var(--border-color)] px-4 py-2.5 flex items-center gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-[var(--text-muted)]"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="text-[13px] font-semibold text-[#3797ef] disabled:opacity-40"
                >
                  Post
                </button>
              </form>
            </div>
          </>
        )}
      </div>

      <ShareModal isOpen={showShare} onClose={() => setShowShare(false)} postId={postId} />
    </div>
  );
};

export default PostDetailModal;
