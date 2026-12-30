export interface AuthUser {
    id: string;
    employeeCode: string;
    loginEmail: string;
    fullName: string;
    role: string;
    departmentId?: string;
    mustChangePassword?: boolean;
}
export declare const CurrentUser: (...dataOrPipes: unknown[]) => ParameterDecorator;
