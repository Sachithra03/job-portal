import type { JobType } from "@/types/job";

// Application Status
export type ApplicationStatus =
    | "pending"
    | "reviewed"
    | "shortlisted"
    | "rejected";

// Candidate Details
export interface ApplicationCandidate {
    _id: string;
    name: string;
    email: string;
}

// Job Details
export interface ApplicantJob {
    _id: string;
    title: string;
    location: string;
    jobType: JobType;
    status: "active" | "closed" | "deleted";
}

// Company Application
export interface CompanyApplication {
    _id: string;
    job: ApplicantJob;
    candidate: ApplicationCandidate;
    status: ApplicationStatus;
    coverLetter?: string;
    cvFileName: string;
    cvMimeType: string;
    cvSize: number;
    createdAt: string;
    updatedAt: string;
}

// Application Pagination
export interface ApplicationPagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

// Company Applicants Query
export interface CompanyApplicantsQuery {
    jobId?: string;
    search?: string;
    status?: ApplicationStatus;
    page?: number;
    limit?: number;
}

// Company Applicants API Response
export interface CompanyApplicantsResponse {
    success: boolean;
    message: string;
    applications: CompanyApplication[];
    pagination: ApplicationPagination;
}

// Update Application Status Input
export interface UpdateApplicationStatusInput {
    status: ApplicationStatus;
}

// Updated Application Response
export interface UpdatedApplication {
    _id: string;
    job: string;
    candidate: string;
    status: ApplicationStatus;
    cvFileName: string;
    createdAt: string;
    updatedAt: string;
}

// Update Application API Response
export interface UpdateApplicationStatusResponse {
    success: boolean;
    message: string;
    application: UpdatedApplication;
}

// Submit Job Application API Response
export interface SubmitApplicationResponse {
    success: boolean;
    message: string;

    application: {
        _id: string;
        job: string;
        candidate: string;
        cvFileId: string;
        cvFileName: string;
        cvMimeType: string;
        cvSize: number;
        coverLetter?: string;
        status: ApplicationStatus;
        createdAt: string;
        updatedAt: string;
    };
}

// ========================================
// CANDIDATE APPLICATION TYPES
// ========================================

// Candidate Company Details
export interface CandidateApplicationCompany {
    _id: string;
    name?: string;
    companyName?: string;
}

// Candidate Job Details
export interface CandidateApplicationJob {
    _id: string;
    title: string;
    location: string;
    jobType: JobType;
    status: "active" | "closed" | "deleted";
    company: CandidateApplicationCompany | null;
    salaryMin?: number;
    salaryMax?: number;
}

// Candidate Application
export interface CandidateApplication {
    _id: string;
    job: CandidateApplicationJob | null;
    status: ApplicationStatus;
    coverLetter?: string;
    cvFileName: string;
    cvMimeType: string;
    cvSize: number;
    createdAt: string;
    updatedAt: string;
}

// Candidate Application Statistics
export interface CandidateApplicationStatistics {
    total: number;
    pending: number;
    reviewed: number;
    shortlisted: number;
    rejected: number;
}

// Candidate Applications Query
export interface MyApplicationsQuery {
    status?: ApplicationStatus;
    page?: number;
    limit?: number;
}

// Candidate Applications API Response
export interface MyApplicationsResponse {
    success: boolean;
    message: string;
    applications: CandidateApplication[];
    pagination: ApplicationPagination;
    statistics: CandidateApplicationStatistics;
}
