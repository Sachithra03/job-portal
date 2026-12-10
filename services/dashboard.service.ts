
import api from "@/lib/axios";

import type {
  CompanyJobsResponse,
  CompanyApplicantsResponse,
  CompanyDashboardData,
} from "@/types/dashboard";

// Get company dashboard data
export async function getCompanyDashboardData(
  signal?: AbortSignal
): Promise<CompanyDashboardData> {

  const [
    jobsResponse,
    activeJobsResponse,
    applicationsResponse,
    pendingApplicationsResponse,
  ] = await Promise.all([

    // Total jobs and recent jobs
    api.get<CompanyJobsResponse>(
      "/jobs/my-jobs",
      {
        params: { limit: 5 },
        signal,
      }
    ),

    // Active jobs
    api.get<CompanyJobsResponse>(
      "/jobs/my-jobs",
      {
        params: {
          status: "active",
          limit: 1,
        },
        signal,
      }
    ),

    // Total applications and recent applications
    api.get<CompanyApplicantsResponse>(
      "/applications/company-applicants",
      {
        params: { limit: 5 },
        signal,
      }
    ),

    // Pending applications
    api.get<CompanyApplicantsResponse>(
      "/applications/company-applicants",
      {
        params: {
          status: "pending",
          limit: 1,
        },
        signal,
      }
    ),

  ]);

  return {
    stats: {
      totalJobs:
        jobsResponse.data.pagination.total,

      activeJobs:
        activeJobsResponse.data.pagination.total,

      totalApplications:
        applicationsResponse.data.pagination.total,

      pendingApplications:
        pendingApplicationsResponse.data.pagination.total,
    },

    recentJobs: jobsResponse.data.jobs,

    recentApplications:
      applicationsResponse.data.applications,
  };
}
