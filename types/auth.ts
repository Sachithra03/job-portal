export type UserRole = "candidate" | "company";

export interface AuthUser{
    id: string;
    name: string;
    email: string;
    role: UserRole;
    companyName?: string;
}

export interface RegisterInput {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    companyName?: string;
}

export interface RegisterResponse {
    success: boolean;
    message: string;
    user: AuthUser;
}

export interface RegisterErrorResponse {
    success?: boolean;
    message?: string;
    errors?: {
        field: string;
        message: string;
    }[];
}

export interface UpdateCandidateProfileInput {
    name: string;
    email: string;
}

export interface UpdateCandidateProfileResponse {
    success: boolean;
    message: string;
    user: AuthUser;
}
