import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { apiRequest, getAvatarUrl } from "../services/api";
import { encryptText, decryptText } from "../utils/crypto";
import {
  ArrowLeft, Search, Send, Image as ImageIcon, Lock, Unlock, Zap, X, Camera
} from "lucide-react";

const DecryptedText = ({ text, secret }) => {
  const [plain, setPlain] = useState(text);
  useEffect(() => {
    if (text && text.startsWith("🔒E2EE:") && secret) {
      decryptText(text, secret).then(setPlain);
    } else {
      setPlain(text);
    }
  }, [text, secret]);
  return <span>{plain}</span>;
};

const Chat = ({ navigateTo, targetChatId }) => {
  const { currentUser, token } = useAuth();
  const { onlineUsers, activeChatMessages, setActiveChatMessages, sendMessage } = useSocket();

  const [threads, setThreads] = useState([]);
  const [activePartner, setActivePartner] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [inputText, setInputText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isE2EE, setIsE2EE] = useState(false);
  const [isViewOnce, setIsViewOnce] = useState(false);
  const [viewOnceMsg, setViewOnceMsg] = useState(null);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const fileInputRef = useRef(null);
  const endRef = useRef(null);

  const loadThreads = async () => {
    setLoadingThreads(true);
    try {
      const data = await apiRequest("/messages/chats", { token });
      const list = Array.isArray(data) ? data : [];
      setThreads(list);
      if (targetChatId) {
        const found = list.find((t) => t.partner?._id === targetChatId);
        if (found) {
          selectPartner(found.partner);
        } else {
          const user = await apiRequest(`/users/profile/${targetChatId}`, { token });
          if (user) selectPartner(user);
        }
      }
    } catch {
      setThreads([]);
    } finally {
      setLoadingThreads(false);
    }
  };

  useEffect(() => {
    loadThreads();
  }, [targetChatId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChatMessages]);

  const selectPartner = async (partner) => {
    setActivePartner(partner);
    setLoadingMsgs(true);
    try {
      const history = await apiRequest(`/messages/history/${partner._id}`, { token });
      setActiveChatMessages(Array.isArray(history) ? history : []);
    } catch {
      setActiveChatMessages([]);
    } finally {
      setLoadingMsgs(false);
    }
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setImageUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!inputText.trim() && !imageUrl) || !activePartner) return;
    const secret = [currentUser._id, activePartner._id].sort().join("-");
    const finalText = isE2EE ? await encryptText(inputText.trim(), secret) : inputText.trim();
    sendMessage(activePartner._id, finalText, imageUrl, imageUrl ? "image" : "", "", isViewOnce);
    setInputText("");
    setImageUrl("");
    setIsViewOnce(false);
  };

  const handleOpenViewOnce = async (msg) => {
    setViewOnceMsg(msg);
    try {
      await apiRequest(`/messages/${msg._id}/view-once-open`, { method: "POST", token });
    } catch {}
  };

  const filteredThreads = threads.filter((t) =>
    !searchQuery.trim() ? true : t.partner?.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex w-full h-[calc(100vh-3.5rem)] md:h-screen bg-[var(--bg-main)] overflow-hidden">
      {/* Left Conversation List matching Figma 0:768 */}
      <aside className={`w-full md:w-80 border-r border-[var(--border-color)] flex flex-col ${activePartner ? "hidden md:flex" : "flex"}`}>
        <header className="flex items-center justify-between h-12 px-4 border-b border-[var(--border-color)]">
          <button onClick={() => navigateTo("feed")} className="md:hidden p-1">
            <ArrowLeft size={20} />
          </button>
          <span className="text-[16px] font-semibold">{currentUser?.username}</span>
          <div className="w-6" />
        </header>

        <div className="p-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-[var(--bg-search)] text-[14px] placeholder:text-[var(--text-muted)] outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingThreads ? (
            <div className="py-10 text-center text-[13px] text-[var(--text-muted)]">Loading chats...</div>
          ) : filteredThreads.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-[var(--text-muted)]">No conversations yet.</div>
          ) : (
            filteredThreads.map((t) => {
              const online = onlineUsers.includes(t.partner?._id);
              const selected = activePartner?._id === t.partner?._id;
              return (
                <div
                  key={t.partner?._id}
                  onClick={() => selectPartner(t.partner)}
                  className={`flex items-center justify-between px-4 py-2.5 cursor-pointer ${
                    selected ? "bg-black/5 dark:bg-white/10" : "hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative flex-shrink-0">
                      <img src={getAvatarUrl(t.partner)} alt="" className="h-14 w-14 rounded-full object-cover border border-[var(--border-color)]" />
                      {online && <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-[var(--bg-main)]" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium truncate">{t.partner?.username}</p>
                      <p className="text-[12.5px] text-[var(--text-muted)] truncate max-w-[170px]">
                        {t.lastMessage?.text?.startsWith("🔒E2EE:") ? "Encrypted message" : t.lastMessage?.text || "Media attachment"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {t.unreadCount > 0 && (
                      <span className="h-2.5 w-2.5 rounded-full bg-[#3797ef]" />
                    )}
                    <Camera size={19} className="text-[var(--text-muted)]" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Chat Conversation */}
      <section className={`flex-1 flex flex-col ${!activePartner ? "hidden md:flex" : "flex"}`}>
        {activePartner ? (
          <>
            <header className="flex items-center justify-between h-14 px-4 border-b border-[var(--border-color)]">
              <div className="flex items-center gap-3">
                <button onClick={() => setActivePartner(null)} className="md:hidden p-1">
                  <ArrowLeft size={21} />
                </button>
                <img
                  src={getAvatarUrl(activePartner)}
                  alt=""
                  onClick={() => navigateTo("profile", activePartner._id)}
                  className="h-9 w-9 rounded-full object-cover cursor-pointer"
                />
                <div>
                  <p className="text-[14px] font-semibold leading-tight">{activePartner.username}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {onlineUsers.includes(activePartner._id) ? "Active now" : "Offline"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsE2EE(!isE2EE)}
                className={`p-2 rounded-lg ${isE2EE ? "text-emerald-500 bg-emerald-500/10" : "text-[var(--text-muted)]"}`}
                title={isE2EE ? "E2EE Active" : "Enable E2EE"}
              >
                {isE2EE ? <Lock size={18} /> : <Unlock size={18} />}
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {loadingMsgs ? (
                <div className="py-16 text-center text-[13px] text-[var(--text-muted)]">Loading messages...</div>
              ) : (
                activeChatMessages.map((msg) => {
                  const isMe = String(msg.sender?._id || msg.sender) === String(currentUser?._id);
                  const secret = [currentUser._id, activePartner._id].sort().join("-");
                  return (
                    <div key={msg._id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[75%] px-3.5 py-2 rounded-2xl text-[14px] ${
                          isMe
                            ? "bg-[#3797ef] text-white rounded-br-sm"
                            : "bg-[var(--bg-search)] text-[var(--text-main)] rounded-bl-sm"
                        }`}
                      >
                        {msg.isViewOnce ? (
                          msg.viewOnceOpened ? (
                            <span className="text-[12px] italic opacity-75">View-once photo opened</span>
                          ) : isMe ? (
                            <span className="text-[12px] font-medium">View-once photo sent</span>
                          ) : (
                            <button onClick={() => handleOpenViewOnce(msg)} className="text-[13px] font-semibold underline flex items-center gap-1">
                              <Zap size={13} /> Tap to view photo
                            </button>
                          )
                        ) : (
                          <>
                            {msg.mediaUrl && <img src={msg.mediaUrl} alt="" className="rounded-xl max-h-60 object-cover mb-1.5" />}
                            {msg.text && <DecryptedText text={msg.text} secret={secret} />}
                          </>
                        )}
                        <span className="block text-[10px] opacity-65 mt-1 text-right">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-[var(--border-color)] space-y-2">
              {imageUrl && (
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <img src={imageUrl} alt="" className="h-14 w-14 rounded-lg object-cover" />
                    <button type="button" onClick={() => setImageUrl("")} className="absolute -top-1.5 -right-1.5 bg-[#ed4956] text-white rounded-full p-0.5">
                      <X size={12} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsViewOnce(!isViewOnce)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border flex items-center gap-1 ${
                      isViewOnce ? "border-[#3797ef] text-[#3797ef]" : "border-[var(--border-color)] text-[var(--text-muted)]"
                    }`}
                  >
                    <Zap size={13} /> View once
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 h-11 px-3 rounded-full border border-[var(--border-input)]">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                  <ImageIcon size={20} />
                </button>
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Message..."
                  className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-[var(--text-muted)]"
                />
                <button type="submit" className="text-[14px] font-semibold text-[#3797ef] px-2">
                  Send
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
            <Send size={40} strokeWidth={1.3} className="text-[var(--text-muted)] mb-3" />
            <h3 className="text-[18px] font-semibold">Your Messages</h3>
            <p className="text-[13px] text-[var(--text-muted)] mt-1">Select a conversation to start messaging.</p>
          </div>
        )}
      </section>

      {viewOnceMsg && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-6" onClick={() => setViewOnceMsg(null)}>
          <button onClick={() => setViewOnceMsg(null)} className="absolute top-4 right-4 text-white p-2">
            <X size={24} />
          </button>
          <img src={viewOnceMsg.mediaUrl} alt="" className="max-h-[80vh] max-w-full object-contain rounded-lg" />
          <p className="text-white/70 text-[12px] mt-4">View-once media — closes permanently after viewing.</p>
        </div>
      )}
    </div>
  );
};

export default Chat;
