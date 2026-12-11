export type UserRole = "candidate" | "company";

export interface AuthUser{
    id: string;
    name: string;
    email: string;
    role: UserRole;
    companyName?: string;
    phone?: string;
    location?: string;
    companyDescription?: string;
    companyWebsite?: string;
}

export interface RegisterInput {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    companyName?: string;
    phone?: string;
    location?: string;
    companyWebsite?: string;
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
    companyName?: string;
    phone?: string;
    location?: string;
    companyDescription?: string;
    companyWebsite?: string;
}

export interface UpdateCandidateProfileResponse {
    success: boolean;
    message: string;
    user: AuthUser;
}
