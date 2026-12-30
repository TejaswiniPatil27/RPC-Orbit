import { ConfigService } from '@nestjs/config';
import { Strategy } from 'passport-jwt';
declare const JwtStrategy_base: new (...args: any[]) => Strategy;
export declare class JwtStrategy extends JwtStrategy_base {
    constructor(config: ConfigService);
    validate(payload: any): Promise<{
        id: any;
        employeeCode: any;
        loginEmail: any;
        fullName: any;
        role: any;
        departmentId: any;
        mustChangePassword: boolean;
    }>;
}
export {};
