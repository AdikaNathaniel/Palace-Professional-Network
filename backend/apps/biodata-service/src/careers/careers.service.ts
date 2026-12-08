import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { RpcException } from '@nestjs/microservices';
import { Model } from 'mongoose';
import { CreateJobDto, JOB_POST_DAYS, SaveSeekerDto } from '@app/shared';
import { AuthUser, AuthUserDocument } from '../schemas/auth-user.schema';
import { Biodata, BiodataDocument } from '../schemas/biodata.schema';
import { CareerProfile, CareerProfileDocument } from '../schemas/career-profile.schema';
import { JobPost, JobPostDocument } from '../schemas/job-post.schema';

const DAY_MS = 24 * 60 * 60 * 1000;

/// Who posted a job / who is open to work, as members see them. The phone
/// number is only used by the app to open a chat; it isn't shown.
type Member = {
  phoneNumber: string;
  fullName: string;
  imageUrl?: string;
  professionCategory?: string;
  placeOfWork?: string;
};

@Injectable()
export class CareersService {
  constructor(
    @InjectModel(JobPost.name) private jobModel: Model<JobPostDocument>,
    @InjectModel(CareerProfile.name) private profileModel: Model<CareerProfileDocument>,
    @InjectModel(Biodata.name) private biodataModel: Model<BiodataDocument>,
    @InjectModel(AuthUser.name) private authUserModel: Model<AuthUserDocument>,
  ) {}

  /// Open jobs, newest first.
  async listJobs(phoneNumber: string) {
    const jobs = await this.jobModel
      .find({ expiresAt: { $gt: new Date() } })
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();
    const members = await this.membersFor(jobs.map((j) => j.postedBy));
    return jobs.map(({ postedBy, ...job }) => ({
      ...job,
      poster: members.get(postedBy) ?? { phoneNumber: postedBy, fullName: 'Member' },
      isMine: postedBy === phoneNumber,
    }));
  }

  async createJob(phoneNumber: string, dto: CreateJobDto) {
    const created = await this.jobModel.create({
      postedBy: phoneNumber,
      title: dto.title.trim(),
      organisation: dto.organisation.trim(),
      location: dto.location.trim(),
      jobType: dto.jobType,
      description: dto.description.trim(),
      howToApply: dto.howToApply?.trim() || undefined,
      expiresAt: new Date(Date.now() + JOB_POST_DAYS * DAY_MS),
    });
    return { _id: String(created._id) };
  }

  /// The poster can remove their job; the membership admin can remove any.
  async deleteJob(phoneNumber: string, jobId: string) {
    const job = await this.jobModel.findById(jobId).catch(() => null);
    if (!job) throw new RpcException({ status: 404, message: 'This job post no longer exists.' });
    if (job.postedBy !== phoneNumber && !(await this.isAdmin(phoneNumber))) {
      throw new RpcException({ status: 403, message: 'You can only remove your own job posts.' });
    }
    await job.deleteOne();
    return { success: true };
  }

  /// Members who are open to work, most recently updated first.
  async listSeekers(phoneNumber: string) {
    const profiles = await this.profileModel
      .find({ lookingForRole: true })
      .sort({ updatedAt: -1 })
      .limit(500)
      .lean();
    const members = await this.membersFor(profiles.map((p) => p.phoneNumber));
    return profiles.map((p) => ({
      _id: String(p._id),
      headline: p.headline,
      expertise: p.expertise,
      experience: p.experience,
      updatedAt: p.updatedAt,
      member: members.get(p.phoneNumber) ?? { phoneNumber: p.phoneNumber, fullName: 'Member' },
      isMe: p.phoneNumber === phoneNumber,
    }));
  }

  async mySeeker(phoneNumber: string) {
    const profile = await this.profileModel.findOne({ phoneNumber }).lean();
    return {
      lookingForRole: !!profile?.lookingForRole,
      headline: profile?.headline ?? '',
      expertise: profile?.expertise ?? '',
      experience: profile?.experience ?? '',
    };
  }

  async saveSeeker(phoneNumber: string, dto: SaveSeekerDto) {
    const expertise = dto.expertise?.trim() ?? '';
    const experience = dto.experience?.trim() ?? '';
    if (dto.lookingForRole && (!expertise || !experience)) {
      throw new RpcException({
        status: 400,
        message: 'Add your expertise and work experience so members know what you bring.',
      });
    }
    await this.profileModel.updateOne(
      { phoneNumber },
      {
        $set: {
          lookingForRole: dto.lookingForRole,
          headline: dto.headline?.trim() ?? '',
          expertise,
          experience,
        },
      },
      { upsert: true },
    );
    return this.mySeeker(phoneNumber);
  }

  /// Name, photo and profession from each member's biodata (falling back to
  /// the name they registered with).
  private async membersFor(phones: string[]): Promise<Map<string, Member>> {
    const unique = [...new Set(phones)];
    const [biodata, accounts] = await Promise.all([
      this.biodataModel.find({ phoneNumber: { $in: unique } }).sort({ createdAt: 1 }).lean(),
      this.authUserModel.find({ phoneNumber: { $in: unique } }).select('phoneNumber fullName').lean(),
    ]);
    const map = new Map<string, Member>();
    for (const a of accounts) {
      map.set(a.phoneNumber, { phoneNumber: a.phoneNumber, fullName: a.fullName || 'Member' });
    }
    // Later records win, matching the newest biodata.
    for (const b of biodata) {
      map.set(b.phoneNumber, {
        phoneNumber: b.phoneNumber,
        fullName: b.fullName,
        imageUrl: b.imageUrl,
        professionCategory: b.professionCategory,
        placeOfWork: b.placeOfWork,
      });
    }
    return map;
  }

  private async isAdmin(phoneNumber: string) {
    const user = await this.authUserModel.findOne({ phoneNumber }).select('role').lean();
    return user?.role === 'admin';
  }
}
