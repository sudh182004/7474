"use client";

import React from 'react';
import { trpc } from '@/app/providers';

export default function JobsPage() {
  const jobsQuery = trpc.jobs.list.useQuery(undefined, { refetchInterval: 5000 });

  const jobs = jobsQuery.data?.items ?? [];

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h2 className="text-2xl font-semibold mb-4">Jobs</h2>
      <div className="space-y-3">
        {jobs.map((j: any) => (
          <div key={j.id} className="p-3 border rounded">
            <div className="flex justify-between">
              <div>
                <div className="font-medium">Job #{j.id}</div>
                <div className="text-sm text-gray-600">{j.file_url}</div>
              </div>
              <div className="text-sm">
                <div>Status: <strong>{j.status}</strong></div>
                <div>Processed: {j.processed ? 'yes' : 'no'}</div>
              </div>
            </div>
            {j.output_url && (
              <div className="mt-2">
                <a href={j.output_url} target="_blank" rel="noreferrer" className="text-blue-600">View output</a>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
