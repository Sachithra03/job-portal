import api from "@/lib/axios";

import type {
    CompanyApplicantsQuery,
    CompanyApplicantsResponse,
    UpdateApplicationStatusInput,
    UpdateApplicationStatusResponse,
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
