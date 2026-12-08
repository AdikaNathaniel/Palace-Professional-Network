import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type JobPostDocument = JobPost & Document;

/// A job opening a member posted on the Careers tab.
@Schema({ timestamps: true })
export class JobPost {
  /// The poster's phone number (their account), for Message and removal.
  @Prop({ required: true, index: true })
  postedBy: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  organisation: string;

  @Prop({ required: true, trim: true })
  location: string;

  @Prop({ required: true })
  jobType: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ trim: true })
  howToApply?: string;

  /// Hidden from the list after this (JOB_POST_DAYS after posting).
  @Prop({ required: true, index: true })
  expiresAt: Date;

  createdAt?: Date;
}

export const JobPostSchema = SchemaFactory.createForClass(JobPost);
