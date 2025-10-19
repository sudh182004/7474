"use client";

import React, { useState, useEffect } from 'react';
import { trpc } from '@/app/providers';
import { useSession, signIn } from 'next-auth/react';

export default function BrandingAdmin() {
  const wsQuery = trpc.workspace.getCurrent.useQuery();
  const update = trpc.workspace.updateBranding.useMutation();
  const { data: session } = useSession();

  const [logo, setLogo] = useState('');
  const [color, setColor] = useState('#2563eb');
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);

  const sigQuery = trpc.video.getUploadSignature.useQuery();

  useEffect(() => {
    if (!session) {
      // redirect to sign in
      signIn();
      return;
    }
    if (wsQuery.data) {
      setLogo(wsQuery.data.logo_url || '');
      setColor(wsQuery.data.primary_color || '#2563eb');
    }
  }, [wsQuery.data]);

  const handleSave = async () => {
    try {
      setMessage('Saving...');
      const res = await update.mutateAsync({ logo_url: logo || undefined, primary_color: color || undefined });
      setMessage('Saved');
    } catch (err: any) {
      setMessage('Error: ' + err.message);
    }
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!sigQuery.data) {
      setMessage('Upload signature not ready');
      return;
    }

    try {
      setUploading(true);
      setMessage('Uploading logo...');

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sigQuery.data.apiKey!);
      formData.append('timestamp', sigQuery.data.timestamp.toString());
      formData.append('signature', sigQuery.data.signature!);
      formData.append('folder', 'silenceremover/logos');

      const res = await fetch(`https://api.cloudinary.com/v1_1/${sigQuery.data.cloudName}/image/upload`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!data.secure_url) throw new Error('Upload failed');

      setLogo(data.secure_url);
      setMessage('Logo uploaded. Saving...');
      await update.mutateAsync({ logo_url: data.secure_url, primary_color: color });
      setMessage('Saved');
    } catch (err: any) {
      setMessage('Upload error: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-semibold mb-4">Workspace Branding</h2>

      <label className="block mb-2">Logo URL or upload</label>
      <input className="w-full mb-2 p-2 border" value={logo} onChange={(e) => setLogo(e.target.value)} />
      <div className="mb-4">
        <input type="file" accept="image/*" onChange={(e) => handleFile(e.target.files ? e.target.files[0] : undefined)} />
        {uploading && <div className="text-sm text-gray-600">Uploading...</div>}
      </div>

      <label className="block mb-2">Primary Color</label>
      <input type="color" className="w-16 h-10 mb-4" value={color} onChange={(e) => setColor(e.target.value)} />

      <div>
        <button onClick={handleSave} className="px-3 py-1 bg-[color:var(--primary)] text-white rounded">Save</button>
      </div>

      {message && <p className="mt-4">{message}</p>}
    </div>
  );
}
