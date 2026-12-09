export type UserRole = "candidate" | "company";

export interface AuthUser{
    id: string;
    name: string;
    email: string;
    role: UserRole;
    companyName?: string;
}