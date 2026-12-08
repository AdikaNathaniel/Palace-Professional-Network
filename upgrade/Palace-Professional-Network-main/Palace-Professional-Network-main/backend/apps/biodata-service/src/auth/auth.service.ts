import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcryptjs';
import {
  ChangePinDto,
  DEFAULT_PIN,
  DiscipleshipProof,
  LoginDto,
  MEMBERSHIP_ADMIN,
  MembershipStatus,
  RegisterDto,
} from '@app/shared';
import { AuthUser, AuthUserDocument } from '../schemas/auth-user.schema';
import { SmsService } from './sms.service';

const INVALID_CREDENTIALS = 'Invalid phone number or PIN.';

/// What the membership admin sees for each registration (never the PIN hash
/// or device tokens).
const REVIEW_FIELDS =
  'phoneNumber fullName zone department discipleshipProof status createdAt reviewedAt reviewedBy rejectionReason';

@Injectable()
export class AuthService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(AuthUser.name) private authUserModel: Model<AuthUserDocument>,
    private readonly jwtService: JwtService,
    private readonly sms: SmsService,
  ) {}

  /// Makes sure the membership admin can sign in. The first time (account
  /// missing, or not yet an admin) they get DEFAULT_PIN and must change it on
  /// sign-in; after that their PIN is left alone on every restart.
  async onApplicationBootstrap() {
    try {
      const { phoneNumber, fullName } = MEMBERSHIP_ADMIN;
      const user = await this.authUserModel.findOne({ phoneNumber });
      if (user?.role === 'admin') return;
      const pinHash = await bcrypt.hash(DEFAULT_PIN, 10);
      if (user) {
        user.role = 'admin';
        user.status = 'approved';
        user.pinHash = pinHash;
        user.mustChangePin = true;
        if (!user.fullName) user.fullName = fullName;
        await user.save();
      } else {
        await this.authUserModel.create({
          phoneNumber,
          fullName,
          pinHash,
          role: 'admin',
          status: 'approved',
          mustChangePin: true,
        });
      }
      this.logger.log(`Membership admin ${phoneNumber} set up with the default PIN.`);
    } catch (err) {
      this.logger.error(`Could not set up the membership admin: ${(err as Error).message}`);
    }
  }

  /// Saves the request for review; the member can't sign in until the admin
  /// approves it. Someone who was declined may apply again.
  async register(dto: RegisterDto & { discipleshipProof?: DiscipleshipProof }) {
    if (!dto.discipleshipProof?.url) {
      throw new RpcException({
        status: 400,
        message: 'Please attach your proof of discipleship classes.',
      });
    }

    const existing = await this.authUserModel.findOne({ phoneNumber: dto.phoneNumber });
    if (existing && existing.status !== 'rejected') {
      throw new RpcException({
        status: 409,
        message:
          existing.status === 'pending'
            ? 'This phone number has already been registered and is awaiting approval.'
            : 'This phone number is already registered.',
      });
    }

    const details = {
      pinHash: await bcrypt.hash(dto.pin, 10),
      fullName: dto.fullName.trim(),
      zone: dto.zone.trim(),
      department: dto.department.trim(),
      discipleshipProof: dto.discipleshipProof,
      status: 'pending' as const,
      reviewedAt: undefined,
      reviewedBy: undefined,
      rejectionReason: undefined,
    };
    if (existing) {
      existing.set(details);
      await existing.save();
    } else {
      await this.authUserModel.create({ phoneNumber: dto.phoneNumber, ...details });
    }

    return {
      status: 'pending' as const,
      message:
        'Your registration has been submitted. You will receive an SMS once your membership has been reviewed.',
    };
  }

  async login(dto: LoginDto) {
    const user = await this.authUserModel.findOne({ phoneNumber: dto.phoneNumber });
    if (!user) {
      // 404, not 401: the app sends unregistered numbers to the Register page.
      throw new RpcException({
        status: 404,
        message: 'This phone number is not registered. Please register to join the network.',
      });
    }

    const valid = await bcrypt.compare(dto.pin, user.pinHash);
    if (!valid) {
      throw new RpcException({ status: 401, message: INVALID_CREDENTIALS });
    }

    // Only after the PIN checks out, so this doesn't reveal who has applied.
    if (user.status === 'pending') {
      throw new RpcException({
        status: 403,
        message:
          'Your membership is still awaiting approval. You will receive an SMS once it has been reviewed.',
      });
    }
    if (user.status === 'rejected') {
      throw new RpcException({
        status: 403,
        message: 'Your membership request was not approved. You may register again.',
      });
    }

    return this.buildSession(user);
  }

  /// The signed-in member's account details, so the app can pick up a role
  /// or PIN-change requirement given after they signed in.
  async me(phoneNumber: string) {
    const user = await this.authUserModel.findOne({ phoneNumber });
    if (!user) {
      throw new RpcException({ status: 404, message: 'Account not found.' });
    }
    return this.profile(user);
  }

  async changePin(phoneNumber: string, dto: ChangePinDto) {
    const user = await this.authUserModel.findOne({ phoneNumber });
    if (!user) {
      throw new RpcException({ status: 404, message: 'Account not found.' });
    }

    const valid = await bcrypt.compare(dto.currentPin, user.pinHash);
    if (!valid) {
      throw new RpcException({ status: 401, message: 'Current PIN is incorrect.' });
    }

    user.pinHash = await bcrypt.hash(dto.newPin, 10);
    user.mustChangePin = false;
    await user.save();

    return { success: true };
  }

  /// Registrations with the given status, newest first. Approved and declined
  /// lists only include reviewed requests (not the members imported before
  /// the review step).
  async listRegistrations(adminPhone: string, status: MembershipStatus = 'pending') {
    await this.assertAdmin(adminPhone);
    const filter =
      status === 'pending' ? { status } : { status, reviewedAt: { $exists: true } };
    const sort: Record<string, 1 | -1> =
      status === 'pending' ? { createdAt: 1 } : { reviewedAt: -1 };
    return this.authUserModel.find(filter).select(REVIEW_FIELDS).sort(sort).limit(200).lean();
  }

  /// Accepts or declines a pending registration and texts the member.
  async reviewRegistration(
    adminPhone: string,
    phoneNumber: string,
    decision: 'approve' | 'reject',
    reason?: string,
  ) {
    await this.assertAdmin(adminPhone);
    const user = await this.authUserModel.findOne({ phoneNumber });
    if (!user || user.status !== 'pending') {
      throw new RpcException({
        status: 404,
        message: 'This registration has already been reviewed or no longer exists.',
      });
    }

    const approved = decision === 'approve';
    user.status = approved ? 'approved' : 'rejected';
    user.reviewedAt = new Date();
    user.reviewedBy = adminPhone;
    user.rejectionReason = approved ? undefined : reason?.trim() || undefined;
    await user.save();

    const name = user.fullName?.split(' ')[0] || 'there';
    const message = approved
      ? `Hello ${name}, your Palace Professional Network membership has been approved. You can now sign in to the app with your phone number and the PIN you created.`
      : `Hello ${name}, your Palace Professional Network membership request was not approved.${
          user.rejectionReason ? ` Reason: ${user.rejectionReason}.` : ''
        } You may register again in the app.`;
    const smsSent = await this.sms.send(user.phoneNumber, message);

    return { status: user.status, smsSent };
  }

  private async assertAdmin(phoneNumber: string) {
    const admin = await this.authUserModel.findOne({ phoneNumber }).select('role').lean();
    if (admin?.role !== 'admin') {
      throw new RpcException({ status: 403, message: 'Only the membership admin can do this.' });
    }
  }

  private profile(user: AuthUserDocument) {
    return {
      phoneNumber: user.phoneNumber,
      fullName: user.fullName,
      role: user.role ?? null,
      mustChangePin: !!user.mustChangePin,
    };
  }

  private buildSession(user: AuthUserDocument) {
    const token = this.jwtService.sign({ sub: user.phoneNumber });
    return { ...this.profile(user), token };
  }
}
