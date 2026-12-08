import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @Matches(/^[0-9+\s-]{7,20}$/, { message: 'Enter a valid phone number' })
  phoneNumber: string;

  @IsString()
  @Matches(/^[0-9]{4}$/, { message: 'PIN must be exactly 4 digits' })
  pin: string;

  @IsString()
  @IsNotEmpty({ message: 'Enter your full name' })
  @MaxLength(100)
  fullName: string;

  @IsString()
  @IsNotEmpty({ message: 'Enter the zone you belong to' })
  @MaxLength(100)
  zone: string;

  @IsString()
  @IsNotEmpty({ message: 'Enter the department you belong to' })
  @MaxLength(100)
  department: string;
}

/// The uploaded proof of discipleship classes, added by the gateway after it
/// stores the file (never sent by the app directly).
export interface DiscipleshipProof {
  url: string;
  name: string;
  mimeType: string;
}

export class ReviewRegistrationDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}
