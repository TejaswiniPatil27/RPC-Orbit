import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') || 'dev_jwt_secret',
    });
  }

  async validate(payload: any) {
    return {
      id: payload.sub,
      employeeCode: payload.employeeCode,
      loginEmail: payload.loginEmail,
      fullName: payload.fullName,
      role: payload.role,
      departmentId: payload.departmentId,
      mustChangePassword: Boolean(payload.mustChangePassword),
    };
  }
}
