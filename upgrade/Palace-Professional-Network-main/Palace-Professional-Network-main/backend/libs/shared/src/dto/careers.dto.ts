import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { JOB_TYPES } from '../constants/careers.constants';

export class CreateJobDto {
  @IsString()
  @IsNotEmpty({ message: 'Enter the job title' })
  @MaxLength(100)
  title: string;

  @IsString()
  @IsNotEmpty({ message: 'Enter the organisation' })
  @MaxLength(100)
  organisation: string;

  @IsString()
  @IsNotEmpty({ message: 'Enter the location' })
  @MaxLength(100)
  location: string;

  @IsIn(JOB_TYPES, { message: 'Choose the job type' })
  jobType: string;

  @IsString()
  @IsNotEmpty({ message: 'Describe the role' })
  @MaxLength(3000)
  description: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  howToApply?: string;
}

/// A member's "open to work" details. Expertise and experience are required
/// while lookingForRole is on (checked in the service).
export class SaveSeekerDto {
  @IsBoolean()
  lookingForRole: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  headline?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  expertise?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  experience?: string;
}
