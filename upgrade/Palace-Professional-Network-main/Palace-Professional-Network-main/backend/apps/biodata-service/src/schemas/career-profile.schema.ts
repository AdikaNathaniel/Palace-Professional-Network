import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type CareerProfileDocument = CareerProfile & Document;

/// A member's "open to work" status and what they bring.
@Schema({ timestamps: true })
export class CareerProfile {
  @Prop({ required: true, unique: true })
  phoneNumber: string;

  @Prop({ default: false })
  lookingForRole: boolean;

  @Prop({ trim: true })
  headline?: string;

  @Prop({ trim: true })
  expertise?: string;

  @Prop({ trim: true })
  experience?: string;

  updatedAt?: Date;
}

export const CareerProfileSchema = SchemaFactory.createForClass(CareerProfile);
