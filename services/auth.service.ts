import api from "@/lib/axios";

import type {
    RegisterInput,
    RegisterResponse,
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
