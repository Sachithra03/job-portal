import api from "@/lib/axios";

import type {
  CreateJobInput,
  CreateJobResponse,
} from "@/types/job";

// Create Job API
export async function createJob(
  data: CreateJobInput,
  signal?: AbortSignal
): Promise<CreateJobResponse> {

  const response = await api.post<CreateJobResponse>(
    "/jobs",
    data,
    {
      signal,
    }
  );

  return response.data;
}
