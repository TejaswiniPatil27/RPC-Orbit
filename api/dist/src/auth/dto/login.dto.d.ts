export declare class LoginDto {
    identifier: string;
    password: string;
    fcmToken?: string;
}
export declare class ChangePasswordDto {
    currentPassword: string;
    newPassword: string;
}
export declare class RegisterFcmTokenDto {
    fcmToken: string;
}
