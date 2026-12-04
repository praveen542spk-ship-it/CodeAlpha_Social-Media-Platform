import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { getApiUrl } from "../services/api";
import { ImagePlus, MapPin } from "lucide-react";

const CreatePostModal = ({ isOpen, onClose, onCreated, initialFile = null }) => {
  const { token } = useAuth();
  const { socket } = useSocket();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [mediaType, setMediaType] = useState("image");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && initialFile) {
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
    if (!selected.type.startsWith("image/") && !selected.type.startsWith("video/")) {
      setError("Please select an image or video file.");
      return;
    }
    setError("");
    setFile(selected);
    setMediaType(selected.type.startsWith("video/") ? "video" : "image");
    setPreview(URL.createObjectURL(selected));
  };

  const resetAndClose = () => {
    setFile(null);
    setPreview("");
    setCaption("");
    setLocation("");
    setError("");
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file && !caption.trim()) {
      setError("Please add a photo/video or caption.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("caption", caption.trim());
      formData.append("location", location.trim());
      if (file) {
        formData.append("file", file);
        formData.append("mediaType", mediaType);
      }
      const res = await fetch(`${getApiUrl()}/posts/create`, {
        method: "POST",
        headers: { Authorization: token },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to publish post.");
      socket?.emit("post-update", { type: "new", postId: data._id });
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
        className="w-full max-w-md bg-white dark:bg-black border border-[var(--border-color)] rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Figma Add Image Top Bar: Cancel | New Post | Share */}
        <div className="flex items-center justify-between h-12 px-4 border-b border-[var(--border-color)] flex-shrink-0">
          <button type="button" onClick={resetAndClose} className="text-[14px] hover:opacity-70">
            Cancel
          </button>
          <h3 className="text-[15px] font-semibold">New Post</h3>
          <button
            type="button"
            disabled={loading}
            onClick={() => document.getElementById("ig-create-post-form")?.requestSubmit()}
            className="text-[14px] font-semibold text-[#3797ef] hover:opacity-75 disabled:opacity-50"
          >
            {loading ? "Sharing..." : "Share"}
          </button>
        </div>

        <form id="ig-create-post-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          {error && (
            <div className="m-4 px-3 py-2 rounded-[5px] bg-[#ed4956]/10 border border-[#ed4956]/30 text-[#ed4956] text-[12px]">
              {error}
            </div>
          )}

          {/* Media Preview / Upload Picker */}
          <div className="aspect-square w-full bg-[#fafafa] dark:bg-[#121212] border-b border-[var(--border-color)] relative flex items-center justify-center overflow-hidden">
            {preview ? (
              mediaType === "video" ? (
                <video src={preview} className="w-full h-full object-cover" controls playsInline />
              ) : (
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              )
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 cursor-pointer p-8 text-center">
                <ImagePlus size={44} strokeWidth={1.3} className="text-[var(--text-muted)]" />
                <span className="text-[14px] font-semibold">Select photo or video</span>
                <span className="text-[12px] text-[#3797ef] font-medium">Choose from device</span>
                <input type="file" accept="image/*,video/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}
          </div>

          <div className="divide-y divide-[var(--border-color)] px-4">
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption..."
              rows={3}
              className="w-full py-3 bg-transparent text-[14px] placeholder:text-[var(--text-muted)] outline-none resize-none"
            />
            <div className="flex items-center gap-2 py-3">
              <MapPin size={16} className="text-[var(--text-muted)]" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Add location"
                className="flex-1 bg-transparent text-[14px] placeholder:text-[var(--text-muted)] outline-none"
              />
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePostModal;
