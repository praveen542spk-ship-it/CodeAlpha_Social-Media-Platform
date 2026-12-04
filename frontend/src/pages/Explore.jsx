import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { apiRequest, getAvatarUrl } from "../services/api";
import { Search, Compass, Heart, MessageCircle, ArrowLeft, Film } from "lucide-react";

const CATEGORIES = ["Reels", "Style", "Sports", "Tech", "Art", "Travel", "Music"];

const Explore = ({ navigateTo }) => {
  const { token } = useAuth();
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showResults, setShowResults] = useState(false);

  const loadExplore = async (q = "") => {
    setLoading(true);
    try {
      const postData = await apiRequest(`/posts/explore?q=${encodeURIComponent(q)}`, { token });
      setPosts(Array.isArray(postData) ? postData : []);
      if (q.trim() && !q.startsWith("#")) {
        const userData = await apiRequest(`/users/search?q=${encodeURIComponent(q)}`, { token });
        setUsers(Array.isArray(userData) ? userData : []);
      } else {
        setUsers([]);
      }
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExplore("");
    apiRequest("/users/suggestions", { token })
      .then((d) => setSuggestions(Array.isArray(d) ? d.slice(0, 6) : []))
      .catch(() => {});
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setShowResults(true);
    loadExplore(query.trim());
  };

  const handleClear = () => {
    setQuery("");
    setShowResults(false);
    setUsers([]);
    loadExplore("");
  };

  return (
    <div className="w-full min-h-screen max-w-4xl mx-auto flex flex-col bg-[var(--bg-main)]">
      {/* Search Bar & Category Chips matching Figma 0:234 */}
      <div className="sticky top-0 z-20 bg-[var(--bg-main)] pt-3 pb-2.5 px-3 border-b border-[var(--border-color)] flex flex-col gap-2.5">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          {showResults && (
            <button type="button" onClick={handleClear} className="p-1.5 hover:opacity-70" aria-label="Back">
              <ArrowLeft size={20} />
            </button>
          )}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-[var(--bg-search)] text-[14px] placeholder:text-[var(--text-muted)] outline-none"
            />
          </div>
          {query.trim() && (
            <button type="submit" className="text-[13px] font-semibold text-[#3797ef] px-2">
              Search
            </button>
          )}
        </form>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                if (cat === "Reels") {
                  navigateTo("reels");
                  return;
                }
                const tag = `#${cat.toLowerCase()}`;
                setQuery(tag);
                setShowResults(true);
                loadExplore(tag);
              }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-[6px] border border-[var(--border-color)] bg-[var(--bg-main)] text-[13px] font-semibold whitespace-nowrap hover:bg-black/5 dark:hover:bg-white/5"
            >
              {cat === "Reels" && <Film size={13} />}
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Searched Accounts or Suggestions */}
      {showResults && users.length > 0 && (
        <div className="border-b border-[var(--border-color)]">
          {users.map((u) => (
            <div
              key={u._id}
              onClick={() => navigateTo("profile", u._id)}
              className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
            >
              <img src={getAvatarUrl(u)} alt="" className="h-11 w-11 rounded-full object-cover border border-[var(--border-color)]" />
              <div className="flex flex-col">
                <span className="font-semibold text-[13.5px]">{u.username}</span>
                <span className="text-[12px] text-[var(--text-muted)] truncate max-w-[220px]">{u.bio || "Instagram user"}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {!showResults && suggestions.length > 0 && (
        <div className="flex items-center gap-3 overflow-x-auto px-3 py-3 border-b border-[var(--border-color)] no-scrollbar">
          {suggestions.map((u) => (
            <div
              key={u._id}
              onClick={() => navigateTo("profile", u._id)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-[var(--border-color)] min-w-[110px] cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
            >
              <img src={getAvatarUrl(u)} alt="" className="h-12 w-12 rounded-full object-cover" />
              <span className="text-[12px] font-semibold truncate max-w-[90px]">{u.username}</span>
              <span className="text-[11px] font-semibold text-[#3797ef]">View</span>
            </div>
          ))}
        </div>
      )}

      {/* 3-Column Tight Grid */}
      {loading ? (
        <div className="grid grid-cols-3 gap-[1.5px]">
          {[...Array(9)].map((_, i) => (
            <div key={i} className="aspect-square bg-black/10 dark:bg-white/10 animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 px-6">
          <Compass className="mx-auto mb-3 text-[var(--text-muted)]" size={34} />
          <h3 className="text-[15px] font-semibold">No posts found</h3>
          <p className="text-[13px] text-[var(--text-muted)] mt-1">Try searching another keyword or hashtag.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-[1.5px]">
          {posts.map((post) => (
            <div
              key={post._id}
              onClick={() => navigateTo("post", post._id)}
              className="relative aspect-square overflow-hidden bg-black/5 dark:bg-[#121212] group cursor-pointer"
            >
              {post.mediaUrl ? (
                post.mediaType === "video" ? (
                  <video src={post.mediaUrl} className="w-full h-full object-cover" muted loop playsInline />
                ) : (
                  <img src={post.mediaUrl} alt="" className="w-full h-full object-cover" />
                )
              ) : (
                <div className="w-full h-full p-3 flex items-center justify-center text-center text-[12px] bg-[var(--bg-elevated)]">
                  {post.caption}
                </div>
              )}

              {post.mediaType === "video" && (
                <Film size={15} className="absolute top-2 right-2 text-white drop-shadow" />
              )}

              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-4 text-white text-[13px] font-semibold transition-opacity">
                <span className="flex items-center gap-1"><Heart size={15} className="fill-white" /> {post.likes?.length || 0}</span>
                <span className="flex items-center gap-1"><MessageCircle size={15} className="fill-white" /> {post.commentsCount || 0}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Explore;
