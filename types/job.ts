export type JobType =
  | "full-time"
  | "part-time"
  | "internship"
  | "contract";

export type JobStatus = "active" | "closed";

// Job data structure
export interface Job {
  _id: string;
  title: string;
  description: string;
  company: string;
  location: string;
  jobType: JobType;
  salaryMin?: number;
  salaryMax?: number;
  experienceLevel?: string;
  skills: string[];
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
}

// Create Job request data
export interface CreateJobInput {
  title: string;
  description: string;
  location: string;
  jobType: JobType;
  salaryMin?: number;
  salaryMax?: number;
  experienceLevel?: string;
  skills: string[];
}

// Create Job API response
export interface CreateJobResponse {
  success: boolean;
  message: string;
  job: Job;
}


// Company Jobs Query Parameters
export interface CompanyJobsQuery {
  search?: string;
  status?: JobStatus;
  page?: number;
  limit?: number;
}

// Pagination Structure
export interface JobPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// Get Company Jobs API Response
export interface CompanyJobsResponse {
  success: boolean;
  message: string;
  jobs: Job[];
  pagination: JobPagination;
}

// Update Job Request Data
export type UpdateJobInput = Partial<CreateJobInput> & {
  status?: JobStatus;
};

// Update Job API Response
export interface UpdateJobResponse {
  success: boolean;
  message: string;
  job: Job;
}

// Delete Job API Response
export interface DeleteJobResponse {
  success: boolean;
  message: string;
}