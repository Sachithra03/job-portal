import api from "@/lib/axios";

import type {
    CompanyApplicantsQuery,
    CompanyApplicantsResponse,
    UpdateApplicationStatusInput,
    UpdateApplicationStatusResponse,
    SubmitApplicationResponse,
    MyApplicationsQuery,
    MyApplicationsResponse,
} from "@/types/application";

// Get Company's Applicants API
export async function getCompanyApplicants(
    query: CompanyApplicantsQuery,
    signal?: AbortSignal
): Promise<CompanyApplicantsResponse> {

    const response = await api.get<CompanyApplicantsResponse>(
        "/applications/company-applicants",
        {
            params: query,
            signal,
        }
    );

    return response.data;
}

// Update Application Status API
export async function updateApplicationStatus(
    applicationId: string,
    data: UpdateApplicationStatusInput,
    signal?: AbortSignal
): Promise<UpdateApplicationStatusResponse> {

    const response = await api.patch<UpdateApplicationStatusResponse>(
        `/applications/${applicationId}`,
        data,
        {
            signal,
        }
    );

    return response.data;
}

// Get Candidate's Own Applications API
export async function getMyApplications(
    query: MyApplicationsQuery,
    signal?: AbortSignal
): Promise<MyApplicationsResponse> {

    // The Redux thunk uses this signal to cancel stale page or filter requests.
    const response = await api.get<MyApplicationsResponse>(
        "/applications/my-applications",
        {
            params: query,
            signal,
        }
    );

    return response.data;
}

// Submit a candidate job application with its CV
export async function submitJobApplication(
    jobId: string,
    cv: File,
    coverLetter: string,
    signal?: AbortSignal
): Promise<SubmitApplicationResponse> {
    // FormData lets the API receive the CV and text fields in one request.
    const formData = new FormData();

    formData.append("jobId", jobId);
    formData.append("coverLetter", coverLetter);
    formData.append("cv", cv);

    const response = await api.post<SubmitApplicationResponse>(
        "/applications",
        formData,
        {
            signal,
        }
    );

    return response.data;
}

// Download a candidate or company-authorized application CV
export async function downloadApplicationCV(
    applicationId: string,
    signal?: AbortSignal
): Promise<Blob> {
    // The server checks ownership before returning the file.
    const response = await api.get<Blob>(
        `/applications/${applicationId}/cv`,
        {
            responseType: "blob",
            signal,
        }
    );

    return response.data;
}
