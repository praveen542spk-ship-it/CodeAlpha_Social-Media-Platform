import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { getApiUrl } from "../services/api";
import { PlusCircle } from "lucide-react";

const CreateStoryModal = ({ isOpen, onClose, onCreated, initialFile = null }) => {
  const { token } = useAuth();
  const { socket } = useSocket();
  const [tab, setTab] = useState("library");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [mediaType, setMediaType] = useState("image");
  const [caption, setCaption] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && initialFile) {
      setTab("library");
      setError("");
      setFile(initialFile);
      setMediaType(initialFile.type?.startsWith("video/") ? "video" : "image");
      setPreview(URL.createObjectURL(initialFile));
    }
  }, [isOpen, initialFile]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setError("");
    setFile(selected);
    setMediaType(selected.type.startsWith("video/") ? "video" : "image");
    setPreview(URL.createObjectURL(selected));
  };

  const resetAndClose = () => {
    setFile(null);
    setPreview("");
    setCaption("");
    setError("");
    onClose();
  };

  const handleShare = async () => {
    if (tab === "library" && !file) {
      setError("Please select a photo or video.");
      return;
    }
    if (tab === "text" && !caption.trim()) {
      setError("Please enter story text.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("caption", caption.trim());
      if (file && tab === "library") {
        formData.append("file", file);
        formData.append("mediaType", mediaType);
      }
      const res = await fetch(`${getApiUrl()}/stories/create`, {
        method: "POST",
        headers: { Authorization: token },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to share story.");
      socket?.emit("story-update", { type: "new", storyId: data._id });
      onCreated?.(data);
      resetAndClose();
    } catch (err) {
      setError(err.message || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/75" onClick={resetAndClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white dark:bg-black border border-[var(--border-color)] rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Figma Top Bar: Cancel | New Story | Share */}
        <div className="flex items-center justify-between h-12 px-4 border-b border-[var(--border-color)]">
          <button type="button" onClick={resetAndClose} className="text-[14px] hover:opacity-70">
            Cancel
          </button>
          <h3 className="text-[15px] font-semibold">New Story</h3>
          <button
            type="button"
            disabled={loading}
            onClick={handleShare}
            className="text-[14px] font-semibold text-[#3797ef] hover:opacity-75 disabled:opacity-50"
          >
            {loading ? "Sharing..." : "Share"}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--border-color)]">
          <button
            type="button"
            onClick={() => setTab("library")}
            className={`flex-1 py-2.5 text-[13px] font-semibold border-b-2 ${
              tab === "library" ? "border-[var(--text-main)] text-[var(--text-main)]" : "border-transparent text-[var(--text-muted)]"
            }`}
          >
            Library
          </button>
          <button
            type="button"
            onClick={() => setTab("text")}
            className={`flex-1 py-2.5 text-[13px] font-semibold border-b-2 ${
              tab === "text" ? "border-[var(--text-main)] text-[var(--text-main)]" : "border-transparent text-[var(--text-muted)]"
            }`}
          >
            Text
          </button>
        </div>

        <div className="p-4 overflow-y-auto">
          {error && (
            <div className="mb-3 px-3 py-2 rounded-[5px] bg-[#ed4956]/10 border border-[#ed4956]/30 text-[#ed4956] text-[12px]">
              {error}
            </div>
          )}

          {tab === "library" ? (
            <div className="aspect-[9/16] max-h-[55vh] w-full rounded-lg border border-dashed border-[var(--border-color)] bg-[#fafafa] dark:bg-[#121212] flex items-center justify-center overflow-hidden relative">
              {preview ? (
                mediaType === "video" ? (
                  <video src={preview} className="w-full h-full object-cover" autoPlay muted loop playsInline />
                ) : (
                  <img src={preview} alt="Story" className="w-full h-full object-cover" />
                )
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 cursor-pointer p-6 text-center">
                  <PlusCircle size={38} strokeWidth={1.5} className="text-[#3797ef]" />
                  <span className="text-[14px] font-semibold">Select from gallery</span>
                  <span className="text-[12px] text-[var(--text-muted)]">Photo or video (max 15s)</span>
                  <input type="file" accept="image/*,video/*" onChange={handleFileChange} className="hidden" />
                </label>
              )}
            </div>
          ) : (
            <div className="aspect-[9/16] max-h-[55vh] w-full rounded-lg bg-gradient-to-b from-[#1e1e1e] to-black flex items-center justify-center p-6">
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Type your story..."
                className="w-full bg-transparent text-white text-center text-xl font-semibold placeholder:text-white/40 outline-none resize-none"
                rows={4}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateStoryModal;
