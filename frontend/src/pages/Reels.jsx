import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { apiRequest, getAvatarUrl } from "../services/api";
import ShareModal from "../components/ShareModal";
import {
  Heart, MessageCircle, Send, Volume2, VolumeX, Play, Pause, Radio, Eye, Film
} from "lucide-react";

const ReelCard = ({ post, isActive, onOpenComments, onShare, onProfile }) => {
  const { currentUser, token } = useAuth();
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [likes, setLikes] = useState(post.likes || []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      v.pause();
      setPlaying(false);
    }
  }, [isActive]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const handleLike = async () => {
    try {
      const data = await apiRequest(`/posts/like/${post._id}`, { method: "PUT", token });
      setLikes(data.likes || []);
    } catch {}
  };

  const isLiked = likes.includes(currentUser?._id);

  return (
    <div className="snap-start relative w-full max-w-[430px] mx-auto h-[calc(100vh-3.5rem)] md:h-screen bg-black flex items-center justify-center overflow-hidden md:border-x md:border-white/10">
      <video
        ref={videoRef}
        src={post.mediaUrl}
        onClick={togglePlay}
        loop
        muted={muted}
        playsInline
        className="w-full h-full object-cover cursor-pointer"
      />

      {!playing && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/15">
          <div className="p-4 rounded-full bg-black/50 text-white">
            <Play size={28} className="fill-white" />
          </div>
        </div>
      )}

      {/* Right Action Rail */}
      <div className="absolute right-3.5 bottom-20 z-20 flex flex-col items-center gap-5 text-white">
        <button onClick={handleLike} className="flex flex-col items-center gap-1">
          <Heart size={27} className={isLiked ? "fill-[#ed4956] text-[#ed4956]" : "text-white"} />
          <span className="text-[12px] font-semibold">{likes.length}</span>
        </button>

        <button onClick={() => onOpenComments(post._id)} className="flex flex-col items-center gap-1">
          <MessageCircle size={27} />
          <span className="text-[12px] font-semibold">{post.commentsCount || 0}</span>
        </button>

        <button onClick={() => onShare(post._id)} className="flex flex-col items-center gap-1">
          <Send size={25} />
        </button>

        <button
          onClick={() => setMuted(!muted)}
          className="p-2 rounded-full bg-black/40 border border-white/15"
          aria-label="Mute toggle"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      {/* Bottom Info matching Figma IGTV Show 0:585 */}
      <div className="absolute bottom-5 left-4 right-16 z-20 text-white space-y-1.5">
        <div
          onClick={() => onProfile(post.user?._id)}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <img src={getAvatarUrl(post.user)} alt="" className="h-8 w-8 rounded-full object-cover border border-white/25" />
          <span className="text-[14px] font-semibold">{post.user?.username}</span>
        </div>
        {post.caption && <p className="text-[13px] text-white/90 line-clamp-2">{post.caption}</p>}
      </div>
    </div>
  );
};

const Reels = ({ navigateTo }) => {
  const { token, currentUser } = useAuth();
  const [mode, setMode] = useState("reels"); // reels | live
  const [reels, setReels] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sharePostId, setSharePostId] = useState(null);
  const [liveComments, setLiveComments] = useState([
    { id: 1, user: "karennne", text: "Amazing stream!" },
    { id: 2, user: "joshua_l", text: "Hello from Tokyo!" },
  ]);
  const [liveInput, setLiveInput] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    apiRequest("/posts/reels", { token })
      .then((d) => setReels(Array.isArray(d) ? d : []))
      .catch(() => setReels([]))
      .finally(() => setLoading(false));
  }, []);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, clientHeight } = containerRef.current;
    if (clientHeight > 0) setActiveIndex(Math.round(scrollTop / clientHeight));
  };

  const handleLiveSend = (e) => {
    e.preventDefault();
    if (!liveInput.trim()) return;
    setLiveComments((prev) => [...prev, { id: Date.now(), user: currentUser?.username || "you", text: liveInput.trim() }]);
    setLiveInput("");
  };

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] md:h-screen bg-black overflow-hidden">
      {/* Mode Switcher: Reels | Live */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-4 text-white text-[14px] font-semibold">
        <button
          onClick={() => setMode("reels")}
          className={mode === "reels" ? "text-white border-b-2 border-white pb-0.5" : "text-white/55"}
        >
          Reels
        </button>
        <button
          onClick={() => setMode("live")}
          className={`flex items-center gap-1.5 ${mode === "live" ? "text-white border-b-2 border-white pb-0.5" : "text-white/55"}`}
        >
          <Radio size={14} className="text-[#ed4956]" /> Live
        </button>
      </div>

      {mode === "live" ? (
        /* Live Simulation View matching Figma 0:343 */
        <div className="relative w-full max-w-[430px] mx-auto h-full bg-gradient-to-b from-[#1a1a1a] to-black flex flex-col justify-between p-4 md:border-x md:border-white/10">
          <div className="pt-10 flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5">
              <img src={getAvatarUrl(currentUser)} alt="" className="h-8 w-8 rounded-full object-cover border border-white/25" />
              <span className="text-[13px] font-semibold">{currentUser?.username}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-[4px] ig-live-badge text-[10px] font-bold tracking-wider uppercase">LIVE</span>
              <span className="px-2 py-0.5 rounded-[4px] bg-black/50 text-[11px] flex items-center gap-1">
                <Eye size={12} /> 128
              </span>
            </div>
          </div>

          <div className="text-center text-white/75 text-[13px] px-6">
            Live broadcast simulation — real-time WebRTC streaming is not enabled on this server.
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {liveComments.map((c) => (
                <div key={c.id} className="text-[13px] text-white">
                  <span className="font-semibold mr-1.5">{c.user}</span>
                  <span className="text-white/85">{c.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleLiveSend} className="flex gap-2">
              <input
                type="text"
                value={liveInput}
                onChange={(e) => setLiveInput(e.target.value)}
                placeholder="Comment..."
                className="flex-1 h-10 px-4 rounded-full bg-transparent border border-white/35 text-white text-[13px] placeholder:text-white/60 outline-none"
              />
              <button type="submit" className="px-4 h-10 rounded-full bg-[#3797ef] text-white text-[13px] font-semibold">
                Send
              </button>
            </form>
          </div>
        </div>
      ) : loading ? (
        <div className="flex h-full items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#3797ef] border-t-transparent" />
        </div>
      ) : reels.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center text-white/70 px-6 text-center">
          <Film size={36} className="mb-3" />
          <p className="text-[15px] font-semibold text-white">No Reels yet</p>
          <p className="text-[13px] mt-1">Upload a video post to watch it here.</p>
        </div>
      ) : (
        <div ref={containerRef} onScroll={handleScroll} className="h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar">
          {reels.map((post, idx) => (
            <ReelCard
              key={post._id}
              post={post}
              isActive={idx === activeIndex}
              onOpenComments={(id) => navigateTo("post", id)}
              onShare={(id) => setSharePostId(id)}
              onProfile={(id) => navigateTo("profile", id)}
            />
          ))}
        </div>
      )}

      <ShareModal isOpen={!!sharePostId} onClose={() => setSharePostId(null)} postId={sharePostId} />
    </div>
  );
};

export default Reels;
