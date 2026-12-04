import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { apiRequest, getApiUrl, getAvatarUrl } from "../services/api";
import {
  Lock, Menu, Grid, Film, Bookmark, UserSquare2, X,
  Settings, Sun, Moon, LogOut, BadgeCheck
} from "lucide-react";

const Profile = ({ navigateTo, userId }) => {
  const { currentUser, token, toggleFollowUser, fetchUserProfile, refreshCurrentUser, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();

  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [activeTab, setActiveTab] = useState("posts"); // posts | reels | saved | tagged
  const [loading, setLoading] = useState(true);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showMenuDrawer, setShowMenuDrawer] = useState(false);
  const [listModal, setListModal] = useState(null); // null | "followers" | "following"

  const [editBio, setEditBio] = useState("");
  const [editWebsite, setEditWebsite] = useState("");
  const [editPicFile, setEditPicFile] = useState(null);
  const [editPicPreview, setEditPicPreview] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const targetUserId = userId || currentUser?._id;
  const isOwnProfile = String(targetUserId) === String(currentUser?._id);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const user = await fetchUserProfile(targetUserId);
      setProfileUser(user);
      const userPosts = await apiRequest(`/posts/user/${targetUserId}`, { token });
      setPosts(Array.isArray(userPosts) ? userPosts : []);
      if (isOwnProfile) {
        try {
          const saved = await apiRequest("/users/saved", { token });
          setSavedPosts(Array.isArray(saved) ? saved : []);
        } catch {
          setSavedPosts([]);
        }
      }
    } catch (err) {
      console.error("Profile load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [targetUserId]);

  useEffect(() => {
    if (showEditModal && profileUser) {
      setEditBio(profileUser.bio || "");
      setEditWebsite(profileUser.websiteLinks?.[0] || "");
      setEditPicPreview(getAvatarUrl(profileUser));
      setEditPicFile(null);
    }
  }, [showEditModal, profileUser]);

  const handleFollowToggle = async () => {
    if (!profileUser) return;
    try {
      await toggleFollowUser(profileUser._id);
      await loadProfile();
      await refreshCurrentUser();
    } catch {}
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      let profilePicData = profileUser?.profilePic || "";
      if (editPicFile) {
        profilePicData = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(editPicFile);
        });
      }
      await apiRequest("/users/profile", {
        method: "PUT",
        token,
        body: {
          bio: editBio,
          profilePic: profilePicData,
          websiteLinks: editWebsite.trim() ? [editWebsite.trim()] : [],
        },
      });
      await refreshCurrentUser();
      await loadProfile();
      setShowEditModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading || !profileUser) {
    return (
      <div className="w-full max-w-4xl mx-auto p-6 space-y-6 animate-pulse">
        <div className="flex items-center gap-6">
          <div className="h-[86px] w-[86px] rounded-full bg-black/10 dark:bg-white/10" />
          <div className="flex-1 h-10 rounded bg-black/10 dark:bg-white/10" />
        </div>
        <div className="grid grid-cols-3 gap-[1.5px]">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-square bg-black/10 dark:bg-white/10" />
          ))}
        </div>
      </div>
    );
  }

  const isFollowing = profileUser.followers?.some((f) => String(f._id || f) === String(currentUser?._id));
  const isLocked = profileUser.isPrivate && !isFollowing && !isOwnProfile;

  const displayedPosts =
    activeTab === "posts"
      ? posts
      : activeTab === "reels"
      ? posts.filter((p) => p.mediaType === "video")
      : activeTab === "saved"
      ? savedPosts
      : [];

  return (
    <div className="w-full min-h-screen max-w-4xl mx-auto flex flex-col bg-[var(--bg-main)]">
      {/* Top Bar matching Figma 0:927 */}
      <header className="flex items-center justify-between h-12 px-4 border-b border-[var(--border-color)] md:border-b-0 md:pt-5">
        <div className="w-8 md:hidden" />
        <div className="flex items-center gap-1.5">
          {profileUser.isPrivate && <Lock size={14} />}
          <h2 className="text-[16px] md:text-[20px] font-semibold flex items-center gap-1">
            {profileUser.username}
            {profileUser.isVerified && <BadgeCheck size={16} className="text-[#3897f0]" />}
          </h2>
        </div>
        {isOwnProfile ? (
          <button
            onClick={() => setShowMenuDrawer(true)}
            className="p-1.5 hover:opacity-70"
            aria-label="Menu"
          >
            <Menu size={22} />
          </button>
        ) : (
          <div className="w-8" />
        )}
      </header>

      {/* Profile Header matching Figma 0:927 */}
      <section className="px-4 py-4 md:py-6 flex flex-col gap-3.5">
        <div className="flex items-center gap-6 md:gap-12">
          <div className="rounded-full border border-[var(--border-color)] p-[2px] flex-shrink-0">
            <img
              src={getAvatarUrl(profileUser)}
              alt={profileUser.username}
              className="h-[86px] w-[86px] md:h-28 md:w-28 rounded-full object-cover"
            />
          </div>

          <div className="flex-1 flex justify-around md:justify-start md:gap-12 text-center md:text-left">
            <div className="flex flex-col">
              <span className="text-[16px] font-semibold">{posts.length}</span>
              <span className="text-[13px] text-[var(--text-muted)]">Posts</span>
            </div>
            <button
              type="button"
              onClick={() => !isLocked && setListModal("followers")}
              className="flex flex-col hover:opacity-75"
            >
              <span className="text-[16px] font-semibold">{profileUser.followers?.length || 0}</span>
              <span className="text-[13px] text-[var(--text-muted)]">Followers</span>
            </button>
            <button
              type="button"
              onClick={() => !isLocked && setListModal("following")}
              className="flex flex-col hover:opacity-75"
            >
              <span className="text-[16px] font-semibold">{profileUser.following?.length || 0}</span>
              <span className="text-[13px] text-[var(--text-muted)]">Following</span>
            </button>
          </div>
        </div>

        {/* Name, Bio, Website */}
        <div className="flex flex-col gap-0.5 text-left">
          <span className="text-[13px] font-semibold">{profileUser.username}</span>
          <p className="text-[13px] leading-[18px] max-w-lg text-[var(--text-main)]/90">
            {profileUser.bio || "Digital creator."}
          </p>
          {profileUser.websiteLinks?.[0] && (
            <a
              href={profileUser.websiteLinks[0].startsWith("http") ? profileUser.websiteLinks[0] : `https://${profileUser.websiteLinks[0]}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] font-medium text-[#3797ef] hover:underline w-max"
            >
              {profileUser.websiteLinks[0].replace(/^https?:\/\//, "")}
            </a>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          {isOwnProfile ? (
            <button
              onClick={() => setShowEditModal(true)}
              className="flex-1 md:flex-none md:px-12 h-[32px] rounded-[6px] border border-[var(--border-input)] bg-[var(--bg-main)] hover:bg-black/[0.03] dark:hover:bg-white/[0.05] text-[13px] font-semibold"
            >
              Edit Profile
            </button>
          ) : (
            <>
              <button
                onClick={handleFollowToggle}
                className={`flex-1 md:flex-none md:px-10 h-[32px] rounded-[6px] text-[13px] font-semibold ${
                  isFollowing
                    ? "border border-[var(--border-input)] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                    : "bg-[#3797ef] hover:bg-[#1877f2] text-white"
                }`}
              >
                {isFollowing ? "Following" : "Follow"}
              </button>
              <button
                onClick={() => navigateTo("chat", profileUser._id)}
                className="flex-1 md:flex-none md:px-10 h-[32px] rounded-[6px] border border-[var(--border-input)] hover:bg-black/[0.03] dark:hover:bg-white/[0.05] text-[13px] font-semibold"
              >
                Message
              </button>
            </>
          )}
        </div>
      </section>

      {/* Tabs & Grid */}
      {isLocked ? (
        <div className="text-center py-20 border-t border-[var(--border-color)] flex flex-col items-center">
          <Lock size={32} className="text-[var(--text-muted)] mb-3" />
          <h3 className="text-[15px] font-semibold">This Account is Private</h3>
          <p className="text-[13px] text-[var(--text-muted)] mt-1">Follow this account to see their photos and videos.</p>
        </div>
      ) : (
        <>
          <div className="flex border-t border-b border-[var(--border-color)]">
            <button
              onClick={() => setActiveTab("posts")}
              className={`flex-1 py-3 flex items-center justify-center gap-1.5 border-b-[1.5px] text-[12px] font-semibold uppercase tracking-wider ${
                activeTab === "posts" ? "border-[var(--text-main)] text-[var(--text-main)]" : "border-transparent text-[var(--text-muted)]"
              }`}
            >
              <Grid size={18} />
              <span className="hidden md:inline">Posts</span>
            </button>
            <button
              onClick={() => setActiveTab("reels")}
              className={`flex-1 py-3 flex items-center justify-center gap-1.5 border-b-[1.5px] text-[12px] font-semibold uppercase tracking-wider ${
                activeTab === "reels" ? "border-[var(--text-main)] text-[var(--text-main)]" : "border-transparent text-[var(--text-muted)]"
              }`}
            >
              <Film size={18} />
              <span className="hidden md:inline">Reels</span>
            </button>
            {isOwnProfile && (
              <button
                onClick={() => setActiveTab("saved")}
                className={`flex-1 py-3 flex items-center justify-center gap-1.5 border-b-[1.5px] text-[12px] font-semibold uppercase tracking-wider ${
                  activeTab === "saved" ? "border-[var(--text-main)] text-[var(--text-main)]" : "border-transparent text-[var(--text-muted)]"
                }`}
              >
                <Bookmark size={18} />
                <span className="hidden md:inline">Saved</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab("tagged")}
              className={`flex-1 py-3 flex items-center justify-center gap-1.5 border-b-[1.5px] text-[12px] font-semibold uppercase tracking-wider ${
                activeTab === "tagged" ? "border-[var(--text-main)] text-[var(--text-main)]" : "border-transparent text-[var(--text-muted)]"
              }`}
            >
              <UserSquare2 size={18} />
              <span className="hidden md:inline">Tagged</span>
            </button>
          </div>

          {displayedPosts.length === 0 ? (
            <div className="text-center py-16 text-[13px] text-[var(--text-muted)]">
              No {activeTab} yet.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-[1.5px]">
              {displayedPosts.map((post) => (
                <div
                  key={post._id}
                  onClick={() => navigateTo("post", post._id)}
                  className="aspect-square bg-black/5 dark:bg-[#121212] relative cursor-pointer overflow-hidden"
                >
                  {post.mediaType === "video" ? (
                    <>
                      <video src={post.mediaUrl} className="w-full h-full object-cover" muted />
                      <Film size={14} className="absolute top-2 right-2 text-white drop-shadow" />
                    </>
                  ) : post.mediaUrl ? (
                    <img src={post.mediaUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full p-3 flex items-center justify-center text-center text-[12px] bg-[var(--bg-elevated)]">
                      {post.caption}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Figma Edit Profile Modal (0:1576) */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/75" onClick={() => setShowEditModal(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-black border border-[var(--border-color)] rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
          >
            <div className="flex items-center justify-between h-12 px-4 border-b border-[var(--border-color)]">
              <button type="button" onClick={() => setShowEditModal(false)} className="text-[14px] hover:opacity-70">
                Cancel
              </button>
              <h3 className="text-[15px] font-semibold">Edit Profile</h3>
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => document.getElementById("ig-edit-profile-form")?.requestSubmit()}
                className="text-[14px] font-semibold text-[#3797ef] hover:opacity-75 disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Done"}
              </button>
            </div>

            <form id="ig-edit-profile-form" onSubmit={handleSaveProfile} className="overflow-y-auto flex-1">
              <div className="py-5 flex flex-col items-center gap-2.5 border-b border-[var(--border-color)]">
                <img src={editPicPreview} alt="" className="h-24 w-24 rounded-full object-cover border border-[var(--border-color)]" />
                <label className="text-[13px] font-semibold text-[#3797ef] cursor-pointer hover:opacity-75">
                  Change Profile Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setEditPicFile(f);
                        setEditPicPreview(URL.createObjectURL(f));
                      }
                    }}
                  />
                </label>
              </div>

              <div className="px-4 divide-y divide-[var(--border-color)]">
                <div className="flex items-center py-3 gap-4">
                  <label className="w-24 text-[14px] flex-shrink-0">Username</label>
                  <span className="flex-1 text-[14px] text-[var(--text-muted)]">{currentUser?.username}</span>
                </div>
                <div className="flex items-center py-3 gap-4">
                  <label className="w-24 text-[14px] flex-shrink-0">Website</label>
                  <input
                    type="text"
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.target.value)}
                    placeholder="Website"
                    className="flex-1 bg-transparent text-[14px] placeholder:text-[var(--text-muted)] outline-none"
                  />
                </div>
                <div className="flex items-start py-3 gap-4">
                  <label className="w-24 text-[14px] pt-0.5 flex-shrink-0">Bio</label>
                  <textarea
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder="Bio"
                    rows={3}
                    className="flex-1 bg-transparent text-[14px] placeholder:text-[var(--text-muted)] outline-none resize-none"
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Figma Profile Menu Drawer (0:1161) */}
      {showMenuDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={() => setShowMenuDrawer(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 h-full bg-white dark:bg-black border-l border-[var(--border-color)] flex flex-col justify-between p-5"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
                <span className="text-[15px] font-semibold">{currentUser?.username}</span>
                <button onClick={() => setShowMenuDrawer(false)}><X size={20} /></button>
              </div>
              <div className="space-y-1 text-[15px]">
                <button
                  onClick={() => { setShowMenuDrawer(false); setActiveTab("saved"); }}
                  className="w-full flex items-center gap-3.5 py-2.5 px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Bookmark size={20} /> <span>Saved</span>
                </button>
                <button
                  onClick={() => { setShowMenuDrawer(false); toggleDarkMode(); }}
                  className="w-full flex items-center gap-3.5 py-2.5 px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                >
                  {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                  <span>{darkMode ? "Classic Light Theme" : "Dark Theme"}</span>
                </button>
                <button
                  onClick={() => { setShowMenuDrawer(false); navigateTo("settings"); }}
                  className="w-full flex items-center gap-3.5 py-2.5 px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Settings size={20} /> <span>Settings</span>
                </button>
              </div>
            </div>

            <button
              onClick={logout}
              className="w-full flex items-center gap-3.5 py-3 px-2 border-t border-[var(--border-color)] text-[#ed4956] text-[15px]"
            >
              <LogOut size={20} /> <span>Log out</span>
            </button>
          </div>
        </div>
      )}

      {/* Followers / Following Modal */}
      {listModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/75" onClick={() => setListModal(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#121212] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-2xl max-h-[65vh] flex flex-col"
          >
            <div className="flex items-center justify-between h-12 px-4 border-b border-[var(--border-color)]">
              <div className="w-5" />
              <h3 className="text-[15px] font-semibold capitalize">{listModal}</h3>
              <button onClick={() => setListModal(null)}><X size={19} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {(listModal === "followers" ? profileUser.followers : profileUser.following)?.length === 0 ? (
                <p className="text-center py-10 text-[13px] text-[var(--text-muted)]">No users yet.</p>
              ) : (
                (listModal === "followers" ? profileUser.followers : profileUser.following).map((u) => (
                  <div
                    key={u._id || u}
                    onClick={() => {
                      setListModal(null);
                      navigateTo("profile", u._id || u);
                    }}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <img src={getAvatarUrl(u)} alt="" className="h-9 w-9 rounded-full object-cover" />
                    <span className="text-[13px] font-semibold">{u.username || "User"}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
