"use client";

import React from 'react';
import { useWorkspace } from '@/app/providers';
import { signIn, signOut, useSession } from 'next-auth/react';

export default function Header() {
  const { data: workspace } = useWorkspace();
  const { data: session } = useSession();

  return (
    <header className="flex items-center justify-between p-4 border-b">
      <div className="flex items-center gap-3">
        {workspace?.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={workspace.logo_url} alt="logo" className="h-8 w-8 object-contain" />
        ) : (
          <div className="h-8 w-8 rounded bg-gray-200" />
        )}
        <h1 className="text-lg font-semibold">{workspace?.name ?? 'SilenceRemover'}</h1>
      </div>

      <div className="flex items-center gap-3">
        <a href="/jobs" className="text-sm">Jobs</a>
        <a href="/admin/branding" className="px-3 py-1 rounded bg-[color:var(--primary)] text-white">Branding</a>
        {session ? (
          <button onClick={() => signOut()} className="px-3 py-1 border">Sign out</button>
        ) : (
          <button onClick={() => signIn()} className="px-3 py-1 border">Sign in</button>
        )}
      </div>
    </header>
  );
}
