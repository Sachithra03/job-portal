import api from "@/lib/axios";

import type {
    CurrentUserResponse,
    LoginInput,
    LoginResponse,
    LogoutResponse,
    RegisterInput,
    RegisterResponse,
    UpdateCandidateProfileInput,
    UpdateCandidateProfileResponse,
} from "@/types/auth";

export async function loginUserRequest(
    input: LoginInput,
    signal?: AbortSignal
): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>(
        "/auth/login",
        input,
        { signal }
    );

    return response.data;
}

export async function getCurrentUserRequest(
    signal?: AbortSignal
): Promise<CurrentUserResponse> {
    const response = await api.get<CurrentUserResponse>(
        "/auth/me",
        { signal }
    );

    return response.data;
}

export async function logoutUserRequest(
    signal?: AbortSignal
): Promise<LogoutResponse> {
    const response = await api.post<LogoutResponse>(
        "/auth/logout",
        undefined,
        { signal }
    );

    return response.data;
}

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
