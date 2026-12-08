import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Request } from 'express';
import { CAREERS_TCP_PATTERNS, CreateJobDto, SaveSeekerDto } from '@app/shared';
import { BIODATA_SERVICE_CLIENT } from '../clients/backend-client.constants';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { sendToService } from '../auth/send-to-service';

type AuthedRequest = Request & { user?: { sub: string } };

/// The Careers tab: job openings members post, and members open to work.
/// Signed-in (so approved) members only.
@Controller('careers')
@UseGuards(JwtAuthGuard)
export class CareersController {
  constructor(@Inject(BIODATA_SERVICE_CLIENT) private readonly client: ClientProxy) {}

  @Get('jobs')
  listJobs(@Req() req: AuthedRequest) {
    return sendToService(this.client, CAREERS_TCP_PATTERNS.LIST_JOBS, { phoneNumber: req.user!.sub });
  }

  @Post('jobs')
  createJob(@Req() req: AuthedRequest, @Body() dto: CreateJobDto) {
    return sendToService(this.client, CAREERS_TCP_PATTERNS.CREATE_JOB, {
      phoneNumber: req.user!.sub,
      dto,
    });
  }

  @Delete('jobs/:id')
  deleteJob(@Req() req: AuthedRequest, @Param('id') jobId: string) {
    return sendToService(this.client, CAREERS_TCP_PATTERNS.DELETE_JOB, {
      phoneNumber: req.user!.sub,
      jobId,
    });
  }

  @Get('seekers')
  listSeekers(@Req() req: AuthedRequest) {
    return sendToService(this.client, CAREERS_TCP_PATTERNS.LIST_SEEKERS, { phoneNumber: req.user!.sub });
  }

  @Get('seekers/me')
  mySeeker(@Req() req: AuthedRequest) {
    return sendToService(this.client, CAREERS_TCP_PATTERNS.MY_SEEKER, { phoneNumber: req.user!.sub });
  }

  @Put('seekers/me')
  saveSeeker(@Req() req: AuthedRequest, @Body() dto: SaveSeekerDto) {
    return sendToService(this.client, CAREERS_TCP_PATTERNS.SAVE_SEEKER, {
      phoneNumber: req.user!.sub,
      dto,
    });
  }
}
