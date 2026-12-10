export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface DashboardJob {
  _id: string;
  title: string;
  location: string;
  jobType: "full-time" | "part-time" | "internship" | "contract";
  status: "active" | "closed";
  createdAt: string;
}

export type ApplicationStatus =
  | "pending"
  | "reviewed"
  | "shortlisted"
  | "rejected";

export interface DashboardApplication {
  _id: string;

  candidate: {
    _id: string;
    name: string;
    email: string;
  } | null;

  job: {
    _id: string;
    title: string;
    location: string;
    status: "active" | "closed" | "deleted";
  } | null;

  status: ApplicationStatus;
  cvFileName: string;
  createdAt: string;
}

export interface CompanyJobsResponse {
  success: boolean;
  message: string;
  jobs: DashboardJob[];
  pagination: Pagination;
}

export interface CompanyApplicantsResponse {
  success: boolean;
  message: string;
  applications: DashboardApplication[];
  pagination: Pagination;
}

export interface DashboardStats {
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  pendingApplications: number;
}

export interface CompanyDashboardData {
  stats: DashboardStats;
  recentJobs: DashboardJob[];
  recentApplications: DashboardApplication[];
}
