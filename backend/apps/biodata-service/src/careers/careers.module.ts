import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthUser, AuthUserSchema } from '../schemas/auth-user.schema';
import { Biodata, BiodataSchema } from '../schemas/biodata.schema';
import { CareerProfile, CareerProfileSchema } from '../schemas/career-profile.schema';
import { JobPost, JobPostSchema } from '../schemas/job-post.schema';
import { CareersController } from './careers.controller';
import { CareersService } from './careers.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: JobPost.name, schema: JobPostSchema },
      { name: CareerProfile.name, schema: CareerProfileSchema },
      { name: Biodata.name, schema: BiodataSchema },
      { name: AuthUser.name, schema: AuthUserSchema },
    ]),
  ],
  controllers: [CareersController],
  providers: [CareersService],
})
export class CareersModule {}
