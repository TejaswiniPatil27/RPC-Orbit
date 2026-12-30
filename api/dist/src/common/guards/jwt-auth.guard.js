"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const passport_1 = require("@nestjs/passport");
const PASSWORD_CHANGE_ALLOWED_PATHS = [
    '/auth/set-password',
    '/auth/change-password',
    '/auth/me',
    '/auth/fcm-token',
];
let JwtAuthGuard = class JwtAuthGuard extends (0, passport_1.AuthGuard)('jwt') {
    async canActivate(context) {
        const canActivate = (await super.canActivate(context));
        if (!canActivate) {
            return false;
        }
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (user?.mustChangePassword) {
            const path = String(request.path || request.url || '').split('?')[0];
            const isAllowed = PASSWORD_CHANGE_ALLOWED_PATHS.some((allowed) => path.endsWith(allowed));
            if (!isAllowed) {
                throw new common_1.ForbiddenException('Password change required before accessing this resource');
            }
        }
        return true;
    }
};
exports.JwtAuthGuard = JwtAuthGuard;
exports.JwtAuthGuard = JwtAuthGuard = __decorate([
    (0, common_1.Injectable)()
], JwtAuthGuard);
//# sourceMappingURL=jwt-auth.guard.js.map