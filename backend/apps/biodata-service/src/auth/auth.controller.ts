import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  AUTH_TCP_PATTERNS,
  ChangePinDto,
  DiscipleshipProof,
  LoginDto,
  MembershipStatus,
  RegisterDto,
} from '@app/shared';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Payload validated by the gateway (the proof is added there, so the
  // whitelisting ValidationPipe here must not strip it).
  @MessagePattern(AUTH_TCP_PATTERNS.REGISTER)
  register(@Payload() data: { dto: RegisterDto; discipleshipProof?: DiscipleshipProof }) {
    return this.authService.register({ ...data.dto, discipleshipProof: data.discipleshipProof });
  }

  @MessagePattern(AUTH_TCP_PATTERNS.LOGIN)
  login(@Payload() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @MessagePattern(AUTH_TCP_PATTERNS.ME)
  me(@Payload() data: { phoneNumber: string }) {
    return this.authService.me(data.phoneNumber);
  }

  @MessagePattern(AUTH_TCP_PATTERNS.CHANGE_PIN)
  changePin(@Payload() data: ChangePinDto & { phoneNumber: string }) {
    const { phoneNumber, ...dto } = data;
    return this.authService.changePin(phoneNumber, dto);
  }

  @MessagePattern(AUTH_TCP_PATTERNS.LIST_REGISTRATIONS)
  listRegistrations(@Payload() data: { adminPhone: string; status?: MembershipStatus }) {
    return this.authService.listRegistrations(data.adminPhone, data.status);
  }

  @MessagePattern(AUTH_TCP_PATTERNS.REVIEW_REGISTRATION)
  reviewRegistration(
    @Payload()
    data: { adminPhone: string; phoneNumber: string; decision: 'approve' | 'reject'; reason?: string },
  ) {
    return this.authService.reviewRegistration(
      data.adminPhone,
      data.phoneNumber,
      data.decision,
      data.reason,
    );
  }
}
