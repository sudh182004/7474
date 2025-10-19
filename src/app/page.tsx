"use client";

import { useState } from "react";
import { trpc } from "@/app/providers";

export default function VideoUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const getSignature = trpc.video.getUploadSignature.useQuery();

  const handleUpload = async () => {
    if (!file || !getSignature.data) return;

    setUploading(true);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", getSignature.data!.apiKey!);
  formData.append("timestamp", getSignature.data!.timestamp.toString());
  formData.append("signature", getSignature.data!.signature!);
  formData.append("folder", "silenceremover");

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${getSignature.data!.cloudName!}/video/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await res.json();
    console.log("Cloudinary response:", data);

    // Now save the record in Postgres via TRPC
    await fetch("/api/trpc/video.save", {
      method: "POST",
      body: JSON.stringify({
        userEmail: "test@example.com",
        fileName: data.original_filename + "." + data.format,
        fileUrl: data.secure_url,
      }),
    });

    setUploading(false);
    alert("Upload complete!");
  };

  return (
    <div>
      <input
        type="file"
        accept="video/*"
        onChange={(e) => e.target.files && setFile(e.target.files[0])}
      />
      <button onClick={handleUpload} disabled={uploading || !file}>
        {uploading ? "Uploading..." : "Upload Video"}
      </button>
    </div>
  );
}
