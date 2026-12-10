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
