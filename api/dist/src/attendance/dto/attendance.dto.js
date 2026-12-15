"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestWfhDto = exports.RequestCorrectionDto = exports.UpdateGeofenceDto = exports.CreateGeofenceDto = exports.SubmitDailyWorkStatusDto = exports.PunchOutDto = exports.PunchInDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
class PunchInDto {
    mode;
    latitude;
    longitude;
    address;
    geofenceId;
}
exports.PunchInDto = PunchInDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: [client_1.PunchMode.GEOFENCE, client_1.PunchMode.LIVE_WFH] }),
    (0, class_validator_1.IsEnum)(client_1.PunchMode),
    __metadata("design:type", String)
], PunchInDto.prototype, "mode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 19.0760 }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], PunchInDto.prototype, "latitude", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 72.8777 }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], PunchInDto.prototype, "longitude", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], PunchInDto.prototype, "address", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], PunchInDto.prototype, "geofenceId", void 0);
class PunchOutDto {
    latitude;
    longitude;
}
exports.PunchOutDto = PunchOutDto;
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], PunchOutDto.prototype, "latitude", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], PunchOutDto.prototype, "longitude", void 0);
class SubmitDailyWorkStatusDto {
    summary;
    tasksCompleted;
}
exports.SubmitDailyWorkStatusDto = SubmitDailyWorkStatusDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Completed society audit review and filed compliance checklist.' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitDailyWorkStatusDto.prototype, "summary", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitDailyWorkStatusDto.prototype, "tasksCompleted", void 0);
class CreateGeofenceDto {
    name;
    address;
    latitude;
    longitude;
    radiusMeters;
    isOffice;
}
exports.CreateGeofenceDto = CreateGeofenceDto;
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateGeofenceDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateGeofenceDto.prototype, "address", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateGeofenceDto.prototype, "latitude", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateGeofenceDto.prototype, "longitude", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreateGeofenceDto.prototype, "radiusMeters", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateGeofenceDto.prototype, "isOffice", void 0);
class UpdateGeofenceDto {
    name;
    address;
    latitude;
    longitude;
    radiusMeters;
    isOffice;
    isActive;
}
exports.UpdateGeofenceDto = UpdateGeofenceDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateGeofenceDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateGeofenceDto.prototype, "address", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateGeofenceDto.prototype, "latitude", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateGeofenceDto.prototype, "longitude", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateGeofenceDto.prototype, "radiusMeters", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateGeofenceDto.prototype, "isOffice", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateGeofenceDto.prototype, "isActive", void 0);
class RequestCorrectionDto {
    date;
    requestedPunchIn;
    requestedPunchOut;
    reason;
}
exports.RequestCorrectionDto = RequestCorrectionDto;
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RequestCorrectionDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RequestCorrectionDto.prototype, "requestedPunchIn", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RequestCorrectionDto.prototype, "requestedPunchOut", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RequestCorrectionDto.prototype, "reason", void 0);
class RequestWfhDto {
    date;
    reason;
}
exports.RequestWfhDto = RequestWfhDto;
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RequestWfhDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RequestWfhDto.prototype, "reason", void 0);
//# sourceMappingURL=attendance.dto.js.map