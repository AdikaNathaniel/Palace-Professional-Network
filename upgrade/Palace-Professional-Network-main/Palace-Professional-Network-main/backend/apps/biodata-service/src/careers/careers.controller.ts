import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CAREERS_TCP_PATTERNS, CreateJobDto, SaveSeekerDto } from '@app/shared';
import { CareersService } from './careers.service';

// Payloads are validated by the gateway; `phoneNumber` always comes from the
// caller's verified token there.
@Controller()
export class CareersController {
  constructor(private readonly careers: CareersService) {}

  @MessagePattern(CAREERS_TCP_PATTERNS.LIST_JOBS)
  listJobs(@Payload() data: { phoneNumber: string }) {
    return this.careers.listJobs(data.phoneNumber);
  }

  @MessagePattern(CAREERS_TCP_PATTERNS.CREATE_JOB)
  createJob(@Payload() data: { phoneNumber: string; dto: CreateJobDto }) {
    return this.careers.createJob(data.phoneNumber, data.dto);
  }

  @MessagePattern(CAREERS_TCP_PATTERNS.DELETE_JOB)
  deleteJob(@Payload() data: { phoneNumber: string; jobId: string }) {
    return this.careers.deleteJob(data.phoneNumber, data.jobId);
  }

  @MessagePattern(CAREERS_TCP_PATTERNS.LIST_SEEKERS)
  listSeekers(@Payload() data: { phoneNumber: string }) {
    return this.careers.listSeekers(data.phoneNumber);
  }

  @MessagePattern(CAREERS_TCP_PATTERNS.MY_SEEKER)
  mySeeker(@Payload() data: { phoneNumber: string }) {
    return this.careers.mySeeker(data.phoneNumber);
  }

  @MessagePattern(CAREERS_TCP_PATTERNS.SAVE_SEEKER)
  saveSeeker(@Payload() data: { phoneNumber: string; dto: SaveSeekerDto }) {
    return this.careers.saveSeeker(data.phoneNumber, data.dto);
  }
}
