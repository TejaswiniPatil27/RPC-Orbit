export interface AuthUser {
    id: string;
    employeeCode: string;
    loginEmail: string;
    fullName: string;
    role: string;
    departmentId?: string;
}
export declare const CurrentUser: (...dataOrPipes: unknown[]) => ParameterDecorator;
