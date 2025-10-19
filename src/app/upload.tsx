"use client";

import { useState } from "react";
import { trpc } from "./providers";

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const mutation = trpc.video.save.useMutation();

  const handleUpload = async () => {
    if (!file) return;

    const tempPath = URL.createObjectURL(file); // or upload via FormData
    const res = await mutation.mutateAsync({
      fileUrl: tempPath,
      fileName: file.name,
      userEmail: "test@example.com",
    });
    console.log("Uploaded:", res);
  };


  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1]); // remove "data:video/mp4;base64,"
      };
      reader.onerror = (error) => reject(error);
    });

  return (
    <div>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button onClick={handleUpload} disabled={mutation.status === 'pending'}>
        {mutation.status === 'pending' ? "Uploading..." : "Upload Video"}
      </button>
      {mutation.isSuccess && (
        <p>Uploaded: {mutation.data?.fileUrl ?? `id:${mutation.data?.videoId}`}</p>
      )}
    </div>
  );
}
