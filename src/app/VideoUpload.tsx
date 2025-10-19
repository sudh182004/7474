"use client";

import { useState } from "react";
import { trpc } from "@/app/providers";

export default function VideoUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");

  // Fetch Cloudinary signature from backend
  const getSignature = trpc.video.getUploadSignature.useQuery();
  const saveMutation = trpc.video.save.useMutation();
  const submitMutation = trpc.video.submitForProcessing.useMutation();

  const handleUpload = async () => {
    if (!file || !getSignature.data) {
      alert("Select a file and wait for signature to load.");
      return;
    }

    setUploading(true);
    setMessage("Uploading to Cloudinary...");

    try {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", getSignature.data!.apiKey!);
  formData.append("timestamp", getSignature.data!.timestamp.toString());
  formData.append("signature", getSignature.data!.signature!);
  formData.append("folder", "silenceremover");

      // Upload video to Cloudinary
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${getSignature.data.cloudName}/video/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await res.json();

      if (!data.secure_url) throw new Error("Cloudinary upload failed");

      setMessage("Submitting video for processing...");

      // Submit for processing: saves job, decrements credits, and enqueues
      const res = await submitMutation.mutateAsync({
        userEmail: "test@example.com",
        fileName: data.original_filename + "." + data.format,
        fileUrl: data.secure_url,
      });

      setMessage(`Job queued (id: ${res.jobId}). Processing will start shortly.`);
      setFile(null);
    } catch (err: any) {
      console.error(err);
      setMessage("Upload failed: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-4 max-w-xl mx-auto">
      <h2 className="text-xl font-bold mb-4">Upload Video</h2>

      <input
        type="file"
        accept="video/*"
        onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
        className="mb-4"
      />

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {uploading ? "Uploading..." : "Upload Video"}
      </button>

      {message && <p className="mt-4">{message}</p>}
    </div>
  );
}
