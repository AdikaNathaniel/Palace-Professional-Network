import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AuthUserDocument = AuthUser & Document;

@Schema({ timestamps: true })
export class AuthUser {
  @Prop({ required: true, unique: true, trim: true })
  phoneNumber: string;

  @Prop({ required: true })
  pinHash: string;

  @Prop({ trim: true })
  fullName?: string;

  /// Bumped by the app's periodic unread-count poll while it's open; drives
  /// "online" / "last seen" in chats.
  @Prop()
  lastSeenAt?: Date;

  /// Firebase Cloud Messaging tokens, one per signed-in device.
  @Prop({ type: [String], default: [] })
  fcmTokens: string[];

  /// Membership review. No default on purpose: accounts from before the
  /// review step have no status and count as approved.
  @Prop({ enum: ['pending', 'approved', 'rejected'] })
  status?: 'pending' | 'approved' | 'rejected';

  /// `admin` reviews registrations (see MEMBERSHIP_ADMIN).
  @Prop()
  role?: 'admin';

  /// Set for an account handed a default PIN; cleared once they change it.
  @Prop()
  mustChangePin?: boolean;

  // Details from the Register page, for the membership review.
  @Prop({ trim: true })
  zone?: string;

  @Prop({ trim: true })
  department?: string;

  @Prop({ type: Object })
  discipleshipProof?: { url: string; name: string; mimeType: string };

  @Prop()
  reviewedAt?: Date;

  @Prop()
  reviewedBy?: string;

  @Prop({ trim: true })
  rejectionReason?: string;

  /// Added by `timestamps: true`.
  createdAt?: Date;
}

export const AuthUserSchema = SchemaFactory.createForClass(AuthUser);
