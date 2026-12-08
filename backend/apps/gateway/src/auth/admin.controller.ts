import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Request } from 'express';
import {
  AUTH_TCP_PATTERNS,
  MEMBERSHIP_STATUSES,
  MembershipStatus,
  ReviewRegistrationDto,
} from '@app/shared';
import { BIODATA_SERVICE_CLIENT } from '../clients/backend-client.constants';
import { JwtAuthGuard } from './jwt-auth.guard';
import { sendToService } from './send-to-service';

type AuthedRequest = Request & { user?: { sub: string } };

/// Membership review for the admin. biodata-service checks the caller's
/// role on every request, so a valid token alone isn't enough.
@Controller('admin/registrations')
@UseGuards(JwtAuthGuard)
export class AdminController {
  constructor(@Inject(BIODATA_SERVICE_CLIENT) private readonly client: ClientProxy) {}

  @Get()
  list(@Req() req: AuthedRequest, @Query('status') status?: string) {
    if (status && !MEMBERSHIP_STATUSES.includes(status as MembershipStatus)) {
      throw new BadRequestException('status must be pending, approved or rejected');
    }
    return sendToService(this.client, AUTH_TCP_PATTERNS.LIST_REGISTRATIONS, {
      adminPhone: req.user!.sub,
      status: status || 'pending',
    });
  }

  @Post(':phoneNumber/approve')
  approve(@Req() req: AuthedRequest, @Param('phoneNumber') phoneNumber: string) {
    return this.review(req, phoneNumber, 'approve');
  }

  @Post(':phoneNumber/reject')
  reject(
    @Req() req: AuthedRequest,
    @Param('phoneNumber') phoneNumber: string,
    @Body() dto: ReviewRegistrationDto,
  ) {
    return this.review(req, phoneNumber, 'reject', dto.reason);
  }

  private review(
    req: AuthedRequest,
    phoneNumber: string,
    decision: 'approve' | 'reject',
    reason?: string,
  ) {
    return sendToService(this.client, AUTH_TCP_PATTERNS.REVIEW_REGISTRATION, {
      adminPhone: req.user!.sub,
      phoneNumber,
      decision,
      reason,
    });
  }
}
