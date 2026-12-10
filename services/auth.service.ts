import api from "@/lib/axios";

import type {
    RegisterInput,
    RegisterResponse,
    UpdateCandidateProfileInput,
    UpdateCandidateProfileResponse,
} from "@/types/auth";

export async function registerUserRequest(
    input: RegisterInput,
    signal?: AbortSignal
): Promise<RegisterResponse> {
    const response = await api.post<RegisterResponse>(
        "/auth/register",
        input,
        { signal }
    );

    return response.data;
}

export async function updateCandidateProfileRequest(
    input: UpdateCandidateProfileInput,
    signal?: AbortSignal
): Promise<UpdateCandidateProfileResponse> {
    const response = await api.patch<UpdateCandidateProfileResponse>(
        "/auth/me",
        input,
        { signal }
    );

    return response.data;
}
