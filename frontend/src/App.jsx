import React, { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { ThemeProvider } from "./context/ThemeContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import OtpVerification from "./pages/OtpVerification";
import Feed from "./pages/Feed";
import Explore from "./pages/Explore";
import Reels from "./pages/Reels";
import Chat from "./pages/Chat";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Notifications from "./pages/Notifications";

import Sidebar from "./components/Sidebar";
import BottomNav from "./components/BottomNav";
import PostDetailModal from "./components/PostDetailModal";

function AppContent() {
  const { currentUser, loading } = useAuth();
  const [view, setView] = useState(() => localStorage.getItem("ig_view") || "feed");
  const [targetId, setTargetId] = useState(() => localStorage.getItem("ig_targetId") || null);
  const [authScreen, setAuthScreen] = useState("login");
  const [resetEmail, setResetEmail] = useState("");
  const [selectedPostId, setSelectedPostId] = useState(null);

  const navigateTo = (viewName, id = null) => {
    if (viewName === "post") {
      setSelectedPostId(id);
    } else {
      setView(viewName);
      setTargetId(id);
      localStorage.setItem("ig_view", viewName);
      if (id) {
        localStorage.setItem("ig_targetId", id);
      } else {
        localStorage.removeItem("ig_targetId");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleOpenCreate = () => {
    if (view !== "feed") {
      navigateTo("feed");
      setTimeout(() => window.dispatchEvent(new CustomEvent("open-create-post")), 80);
    } else {
      window.dispatchEvent(new CustomEvent("open-create-post"));
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[var(--bg-main)] text-[var(--text-main)]">
        <span className="font-script text-[48px] leading-none mb-4 select-none">VibeShare</span>
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#3797ef] border-t-transparent" />
      </div>
    );
  }

  if (!currentUser) {
    if (authScreen === "register") return <Register setScreen={setAuthScreen} />;
    if (authScreen === "forgot") return <ForgotPassword setScreen={setAuthScreen} setEmail={setResetEmail} />;
    if (authScreen === "otp") return <OtpVerification setScreen={setAuthScreen} email={resetEmail} />;
    return <Login setScreen={setAuthScreen} />;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-main)] flex w-full">
      <Sidebar currentView={view} navigateTo={navigateTo} />
      <main className="flex-1 flex flex-col pb-14 md:pb-0 md:ml-[72px] xl:ml-60 min-h-screen max-w-full overflow-x-hidden">
        {view === "feed" && <Feed navigateTo={navigateTo} />}
        {view === "explore" && <Explore navigateTo={navigateTo} />}
        {view === "reels" && <Reels navigateTo={navigateTo} />}
        {view === "chat" && <Chat navigateTo={navigateTo} targetChatId={targetId} />}
        {view === "profile" && <Profile navigateTo={navigateTo} userId={targetId || currentUser._id} />}
        {view === "settings" && <Settings navigateTo={navigateTo} />}
        {view === "notifications" && <Notifications navigateTo={navigateTo} />}
      </main>
      <BottomNav currentView={view} navigateTo={navigateTo} />
      {selectedPostId && (
        <PostDetailModal
          postId={selectedPostId}
          onClose={() => setSelectedPostId(null)}
          navigateTo={navigateTo}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <AppContent />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
