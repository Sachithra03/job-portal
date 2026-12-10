import api from "@/lib/axios";

import type {
  CreateJobInput,
  CreateJobResponse,
  CompanyJobsQuery,
  CompanyJobsResponse,
  PublicJobsQuery,
  PublicJobsResponse,
  UpdateJobInput,
  UpdateJobResponse,
  DeleteJobResponse,
} from "@/types/job";

// Create Job API
export async function createJob(
  data: CreateJobInput,
  signal?: AbortSignal
): Promise<CreateJobResponse> {
  const response = await api.post<CreateJobResponse>(
    "/jobs",
    data,
    { signal }
  );

  return response.data;
}

// Get Company's Jobs API
export async function getCompanyJobs(
  query: CompanyJobsQuery,
  signal?: AbortSignal
): Promise<CompanyJobsResponse> {
  const response = await api.get<CompanyJobsResponse>(
    "/jobs/my-jobs",
    {
      params: query,
      signal,
    }
  );

  return response.data;
}

// Get Public Jobs API
export async function getPublicJobs(
  query: PublicJobsQuery,
  signal?: AbortSignal
): Promise<PublicJobsResponse> {
  const response = await api.get<PublicJobsResponse>(
    "/jobs",
    {
      params: query,
      signal,
    }
  );

  return response.data;
}

// Update Job API
export async function updateJob(
  jobId: string,
  data: UpdateJobInput,
  signal?: AbortSignal
): Promise<UpdateJobResponse> {
  const response = await api.patch<UpdateJobResponse>(
    `/jobs/${jobId}`,
    data,
    { signal }
  );

  return response.data;
}

// Delete Job API
export async function deleteJob(
  jobId: string,
  signal?: AbortSignal
): Promise<DeleteJobResponse> {
  const response = await api.delete<DeleteJobResponse>(
    `/jobs/${jobId}`,
    { signal }
  );

  return response.data;
}