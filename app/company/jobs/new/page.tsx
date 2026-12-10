
"use client";

import { useEffect, useState } from "react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  createJob,
  resetCreateJobStatus,
} from "@/features/jobs/jobSlice";

import CreateJobForm from "@/components/jobs/CreateJobForm";

import type { CreateJobInput } from "@/types/job";

export default function NewJobPage() {

  const dispatch = useAppDispatch();

  // Get job creation state from Redux
  const { createStatus, error } = useAppSelector(
    (state) => state.jobs
  );

  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);

  // Reset previous status when page loads
  useEffect(() => {
    dispatch(resetCreateJobStatus());
  }, [dispatch]);

  async function handleCreateJob(data: CreateJobInput) {

    setSuccessMessage(null);

    // Dispatch Redux Async Thunk
    await dispatch(createJob(data)).unwrap();

    setSuccessMessage("Job created successfully!");

    // Reset Redux creation status
    dispatch(resetCreateJobStatus());
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Post a New Job
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Create a new job vacancy for candidates.
        </p>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-400"
        >
          {successMessage}
        </div>
      )}

      {/* Create Job Form */}
      <CreateJobForm
        onSubmit={handleCreateJob}
        isSubmitting={createStatus === "loading"}
        serverError={error}
      />

    </div>
  );
}
