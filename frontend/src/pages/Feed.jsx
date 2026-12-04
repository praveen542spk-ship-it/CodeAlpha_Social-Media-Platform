import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { apiRequest, getAvatarUrl } from "../services/api";
import StoryViewer from "../components/StoryViewer";
import CreatePostModal from "../components/CreatePostModal";
import CreateStoryModal from "../components/CreateStoryModal";
import ShareModal from "../components/ShareModal";
import {
  Camera, Film, Send, Heart, MessageCircle, Bookmark,
  MoreHorizontal, BadgeCheck, Compass
} from "lucide-react";

const AutoplayVideo = ({ src }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.muted = true;
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.5 }
    );
    observer.observe(video);
    return () => observer.unobserve(video);
  }, []);

  return <video ref={videoRef} src={src} className="w-full max-h-[540px] object-cover bg-black" controls playsInline muted loop />;
};

const Feed = ({ navigateTo }) => {
  const { currentUser, token, refreshCurrentUser } = useAuth();
  const { socket, pushRESTNotification } = useSocket();

  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(10);

  const [showCreatePost, setShowCreatePost] = useState(false);
  const [pendingPostFile, setPendingPostFile] = useState(null);
  const [showCreateStory, setShowCreateStory] = useState(false);
  const [pendingStoryFile, setPendingStoryFile] = useState(null);
  const [activeStoryGroup, setActiveStoryGroup] = useState(null);
  const [sharePostId, setSharePostId] = useState(null);
  const [menuPostId, setMenuPostId] = useState(null);
  const [heartOverlayId, setHeartOverlayId] = useState(null);
  const lastTapRef = useRef(0);
  const storyGalleryInputRef = useRef(null);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const [feedData, storyData] = await Promise.all([
        apiRequest("/posts/feed", { token }),
        apiRequest("/stories/feed", { token }),
      ]);
      setPosts(Array.isArray(feedData) ? feedData : []);
      setStories(Array.isArray(storyData) ? storyData : []);
    } catch (err) {
      console.error("Feed load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
    if (window.__pendingPostFile) {
      setPendingPostFile(window.__pendingPostFile);
      setShowCreatePost(true);
      window.__pendingPostFile = null;
    }
    const openWithFile = (e) => {
      const f = e.detail || window.__pendingPostFile;
      if (f) {
        setPendingPostFile(f);
        setShowCreatePost(true);
        window.__pendingPostFile = null;
      }
    };
    window.addEventListener("open-create-post-with-file", openWithFile);
    return () => window.removeEventListener("open-create-post-with-file", openWithFile);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onPostUpdate = (data) => {
      if (data.type === "like") {
        setPosts((prev) => prev.map((p) => (p._id === data.postId ? { ...p, likes: data.likes } : p)));
      } else if (data.type === "delete") {
        setPosts((prev) => prev.filter((p) => p._id !== data.postId));
      } else if (data.type === "new") {
        loadFeed();
      }
    };
    const onStoryUpdate = () => loadFeed();
    socket.on("post-updated", onPostUpdate);
    socket.on("story-updated", onStoryUpdate);
    return () => {
      socket.off("post-updated", onPostUpdate);
      socket.off("story-updated", onStoryUpdate);
    };
  }, [socket]);

  const handleLike = async (post, forceLike = false) => {
    const alreadyLiked = post.likes?.includes(currentUser?._id);
    if (forceLike && alreadyLiked) return;
    try {
      const data = await apiRequest(`/posts/like/${post._id}`, { method: "PUT", token });
      setPosts((prev) => prev.map((p) => (p._id === post._id ? { ...p, likes: data.likes } : p)));
      socket?.emit("post-update", { postId: post._id, type: "like", likes: data.likes });
      if (!alreadyLiked && post.user?._id !== currentUser?._id) {
        pushRESTNotification(post.user._id, {
          type: "like",
          sender: { _id: currentUser._id, username: currentUser.username, profilePic: currentUser.profilePic },
          post: { _id: post._id, mediaUrl: post.mediaUrl, mediaType: post.mediaType },
          createdAt: new Date().toISOString(),
        });
      }
    } catch {}
  };

  const handleDoubleTap = (post) => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      handleLike(post, true);
      setHeartOverlayId(post._id);
      setTimeout(() => setHeartOverlayId(null), 700);
    }
    lastTapRef.current = now;
  };

  const handleSave = async (postId) => {
    try {
      await apiRequest(`/users/save/${postId}`, { method: "PUT", token });
      await refreshCurrentUser();
    } catch {}
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Delete this post?")) return;
    try {
      await apiRequest(`/posts/${postId}`, { method: "DELETE", token });
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      socket?.emit("post-update", { postId, type: "delete" });
    } catch {}
  };

  const myStoryGroup = stories.find((g) => String(g.user?._id) === String(currentUser?._id));
  const otherStories = stories.filter((g) => String(g.user?._id) !== String(currentUser?._id));

  const handleStoryFilePicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPendingStoryFile(file);
    setShowCreateStory(true);
  };

  return (
    <div className="w-full min-h-screen flex justify-center bg-[var(--bg-main)]">
      {/* Hidden direct gallery picker for Mobile Story Upload */}
      <input
        ref={storyGalleryInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleStoryFilePicked}
        className="hidden"
      />

      <div className="w-full max-w-[470px] flex flex-col md:py-4">
        {/* Mobile Top Bar matching Figma 0:127 */}
        <header className="md:hidden sticky top-0 z-20 flex items-center justify-between h-12 px-3.5 bg-white dark:bg-black border-b border-[var(--border-color)]">
          <button
            onClick={() => storyGalleryInputRef.current?.click()}
            className="p-1 text-[var(--text-main)]"
            aria-label="Add Story"
          >
            <Camera size={23} strokeWidth={1.75} />
          </button>

          <span
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="font-script text-[32px] leading-none select-none cursor-pointer"
          >
            VibeShare
          </span>

          <div className="flex items-center gap-3.5">
            <button onClick={() => navigateTo("reels")} className="p-1" aria-label="Reels">
              <Film size={22} strokeWidth={1.75} />
            </button>
            <button onClick={() => navigateTo("chat")} className="p-1" aria-label="Direct Messages">
              <Send size={21} strokeWidth={1.75} />
            </button>
          </div>
        </header>

        {/* Horizontal Stories Tray matching Figma 0:69 */}
        <div className="flex items-center gap-4 overflow-x-auto px-3.5 py-3 border-b border-[var(--border-color)] no-scrollbar bg-[var(--bg-main)]">
          {/* Your Story (Mobile: + opens gallery directly; Desktop: view only, no upload) */}
          <div className="flex flex-col items-center flex-shrink-0">
            <div
              onClick={() => {
                if (myStoryGroup) {
                  setActiveStoryGroup(myStoryGroup);
                } else if (window.innerWidth < 768) {
                  storyGalleryInputRef.current?.click();
                }
              }}
              className={`h-[62px] w-[62px] rounded-full mb-1.5 relative flex items-center justify-center ${
                myStoryGroup || (typeof window !== "undefined" && window.innerWidth < 768) ? "cursor-pointer" : "cursor-default"
              } ${
                myStoryGroup ? "ig-story-ring p-[2px]" : "border border-[var(--border-color)] p-[2px]"
              }`}
            >
              <div className="h-full w-full rounded-full bg-[var(--bg-main)] p-[2px]">
                <img src={getAvatarUrl(currentUser)} alt="Your Story" className="h-full w-full rounded-full object-cover" />
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  storyGalleryInputRef.current?.click();
                }}
                className="md:hidden absolute bottom-0 right-0 h-5 w-5 rounded-full bg-[#3797ef] text-white text-[13px] font-bold border-2 border-[var(--bg-main)] flex items-center justify-center"
                title="Add Story"
              >
                +
              </button>
            </div>
            <span className="text-[11.5px] text-[var(--text-main)]">Your Story</span>
          </div>

          {/* Friends' Stories */}
          {otherStories.map((group) => {
            const hasUnviewed = group.stories?.some(
              (st) => !st.viewers?.some((v) => String(v.user?._id || v.user) === String(currentUser?._id))
            );
            return (
              <div
                key={group.user?._id}
                onClick={() => setActiveStoryGroup(group)}
                className="flex flex-col items-center flex-shrink-0 cursor-pointer"
              >
                <div
                  className={`h-[62px] w-[62px] rounded-full mb-1.5 flex items-center justify-center ${
                    hasUnviewed ? "ig-story-ring p-[2px]" : "border border-[var(--border-color)] p-[2px]"
                  }`}
                >
                  <div className="h-full w-full rounded-full bg-[var(--bg-main)] p-[2px]">
                    <img src={getAvatarUrl(group.user)} alt="" className="h-full w-full rounded-full object-cover" />
                  </div>
                </div>
                <span className="text-[11.5px] truncate max-w-[68px]">{group.user?.username}</span>
              </div>
            );
          })}
        </div>

        {/* Feed Content */}
        {loading ? (
          <div className="space-y-6 py-4">
            {[1, 2].map((n) => (
              <div key={n} className="animate-pulse border-b border-[var(--border-color)] pb-4">
                <div className="flex items-center gap-3 px-3.5 py-2.5">
                  <div className="h-8 w-8 rounded-full bg-black/10 dark:bg-white/10" />
                  <div className="h-3 w-28 rounded bg-black/10 dark:bg-white/10" />
                </div>
                <div className="aspect-square w-full bg-black/10 dark:bg-white/10" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-20 px-6">
            <Compass className="mx-auto mb-3 text-[var(--text-muted)]" size={36} />
            <h3 className="text-[16px] font-semibold">Welcome to VibeShare</h3>
            <p className="text-[13px] text-[var(--text-muted)] mt-1">
              Follow people or explore trending posts to fill your feed.
            </p>
            <button
              onClick={() => navigateTo("explore")}
              className="mt-4 px-5 py-2 rounded-[5px] bg-[#3797ef] text-white text-[13px] font-semibold"
            >
              Explore
            </button>
          </div>
        ) : (
          <div className="flex flex-col">
            {posts.slice(0, visibleCount).map((post) => {
              const isLiked = post.likes?.includes(currentUser?._id);
              const isSaved = currentUser?.savedPosts?.includes(post._id);
              const isOwner = String(post.user?._id) === String(currentUser?._id);

              return (
                <article
                  key={post._id}
                  className="bg-[var(--bg-main)] border-b border-[var(--border-color)] md:border md:rounded-lg md:my-2.5 overflow-hidden"
                >
                  {/* Post Header (54px) */}
                  <div className="flex items-center justify-between h-[54px] px-3.5">
                    <div
                      className="flex items-center gap-2.5 cursor-pointer"
                      onClick={() => navigateTo("profile", post.user?._id)}
                    >
                      <img src={getAvatarUrl(post.user)} alt="" className="h-8 w-8 rounded-full object-cover border border-[var(--border-color)]" />
                      <div className="flex flex-col">
                        <span className="text-[13px] font-semibold leading-[18px] flex items-center gap-1">
                          {post.user?.username}
                          {post.user?.isVerified && <BadgeCheck size={13} className="text-[#3897f0]" />}
                        </span>
                        {post.location && <span className="text-[11px] text-[var(--text-muted)]">{post.location}</span>}
                      </div>
                    </div>

                    <div className="relative">
                      <button
                        onClick={() => setMenuPostId(menuPostId === post._id ? null : post._id)}
                        className="p-1.5 hover:opacity-60"
                        aria-label="Post options"
                      >
                        <MoreHorizontal size={20} />
                      </button>
                      {menuPostId === post._id && (
                        <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-[#121212] border border-[var(--border-color)] rounded-lg shadow-xl z-20 text-[12px] overflow-hidden">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(`${window.location.origin}/posts/${post._id}`);
                              setMenuPostId(null);
                            }}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            Copy Link
                          </button>
                          <button
                            onClick={() => {
                              handleSave(post._id);
                              setMenuPostId(null);
                            }}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 border-t border-[var(--border-color)]"
                          >
                            {isSaved ? "Unsave" : "Save"}
                          </button>
                          {isOwner && (
                            <button
                              onClick={() => {
                                handleDeletePost(post._id);
                                setMenuPostId(null);
                              }}
                              className="w-full px-3.5 py-2.5 text-left text-[#ed4956] font-semibold hover:bg-[#ed4956]/10 border-t border-[var(--border-color)]"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Post Media */}
                  {post.mediaUrl && (
                    <div
                      onClick={() => handleDoubleTap(post)}
                      className="relative w-full bg-black flex items-center justify-center cursor-pointer select-none"
                    >
                      {post.mediaType === "video" ? (
                        <AutoplayVideo src={post.mediaUrl} />
                      ) : (
                        <img src={post.mediaUrl} alt="" className="w-full max-h-[540px] object-cover" />
                      )}
                      {heartOverlayId === post._id && (
                        <Heart size={76} className="absolute text-white fill-white drop-shadow-2xl animate-ping" />
                      )}
                    </div>
                  )}

                  {/* Bottom Actions, Likes, Caption, Timestamp */}
                  <div className="px-3.5 py-3 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button onClick={() => handleLike(post)} className="hover:opacity-65" aria-label="Like">
                          <Heart size={24} strokeWidth={1.75} className={isLiked ? "fill-[#ed4956] text-[#ed4956]" : ""} />
                        </button>
                        <button onClick={() => navigateTo("post", post._id)} className="hover:opacity-65" aria-label="Comment">
                          <MessageCircle size={24} strokeWidth={1.75} />
                        </button>
                        <button onClick={() => setSharePostId(post._id)} className="hover:opacity-65" aria-label="Share">
                          <Send size={22} strokeWidth={1.75} />
                        </button>
                      </div>
                      <button onClick={() => handleSave(post._id)} className="hover:opacity-65" aria-label="Save">
                        <Bookmark size={23} strokeWidth={1.75} className={isSaved ? "fill-current" : ""} />
                      </button>
                    </div>

                    <div className="text-[13px] font-semibold">
                      {(post.likes?.length || 0).toLocaleString()} {post.likes?.length === 1 ? "like" : "likes"}
                    </div>

                    {post.caption && (
                      <p className="text-[13.5px] leading-[18px]">
                        <span
                          onClick={() => navigateTo("profile", post.user?._id)}
                          className="font-semibold mr-1.5 cursor-pointer hover:underline"
                        >
                          {post.user?.username}
                        </span>
                        {post.caption}
                      </p>
                    )}

                    {(post.commentsCount || 0) > 0 && (
                      <button
                        onClick={() => navigateTo("post", post._id)}
                        className="text-left text-[13px] text-[var(--text-muted)]"
                      >
                        View all {post.commentsCount} comments
                      </button>
                    )}

                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(post.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric" })}
                    </span>
                  </div>
                </article>
              );
            })}

            {visibleCount < posts.length && (
              <button
                onClick={() => setVisibleCount((c) => c + 10)}
                className="my-4 mx-auto px-5 py-2 rounded-[6px] border border-[var(--border-color)] text-[13px] font-semibold hover:bg-black/5 dark:hover:bg-white/5"
              >
                Load more posts
              </button>
            )}
          </div>
        )}
      </div>

      <StoryViewer
        group={activeStoryGroup}
        onClose={() => setActiveStoryGroup(null)}
        onDeleted={loadFeed}
      />
      <CreatePostModal
        isOpen={showCreatePost}
        initialFile={pendingPostFile}
        onClose={() => {
          setShowCreatePost(false);
          setPendingPostFile(null);
        }}
        onCreated={loadFeed}
      />
      <CreateStoryModal
        isOpen={showCreateStory}
        initialFile={pendingStoryFile}
        onClose={() => {
          setShowCreateStory(false);
          setPendingStoryFile(null);
        }}
        onCreated={loadFeed}
      />
      <ShareModal isOpen={!!sharePostId} onClose={() => setSharePostId(null)} postId={sharePostId} />
    </div>
  );
};

export default Feed;
