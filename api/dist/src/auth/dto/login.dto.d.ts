export declare class LoginDto {
    identifier: string;
    password: string;
    fcmToken?: string;
}
export declare class SetPasswordDto {
    newPassword: string;
    confirmPassword: string;
}
export declare class ChangePasswordDto {
    currentPassword: string;
    newPassword: string;
    confirmPassword?: string;
}
export declare class RegisterFcmTokenDto {
    fcmToken: string;
}
