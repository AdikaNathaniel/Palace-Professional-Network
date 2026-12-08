/**
 * Shapes returned by the gateway. Dates stay ISO strings here; parse them
 * where they're displayed.
 */

export type UserSession = {
  phoneNumber: string;
  fullName?: string | null;
  token: string;
  /** `admin` reviews membership registrations. */
  role?: 'admin' | null;
  /** Signed in with a default PIN: must choose a new one first. */
  mustChangePin?: boolean;
};

/** GET /auth/me: the account details that can change after sign-in. */
export type AccountInfo = Omit<UserSession, 'token'>;

export type MembershipStatus = 'pending' | 'approved' | 'rejected';

/** A registration as the membership admin sees it. */
export type Registration = {
  _id: string;
  phoneNumber: string;
  fullName?: string;
  zone?: string;
  department?: string;
  discipleshipProof?: { url: string; name: string; mimeType: string };
  status: MembershipStatus;
  createdAt?: string;
  reviewedAt?: string;
  rejectionReason?: string;
};

export type Biodata = {
  _id?: string;
  fullName: string;
  ageRange: string;
  gender: string;
  maritalStatus: string;
  email?: string | null;
  phoneNumber: string;
  professionCategory: string;
  professionSubCategory?: string | null;
  placeOfWork: string;
  imageUrl?: string | null;
  createdAt?: string;
};

export type BiodataOptions = {
  ageRanges: string[];
  genders: string[];
  maritalStatuses: string[];
  professionCategories: string[];
  professionSubCategories: Record<string, string[]>;
};

/** Fields for POST /biodata (sent as multipart, with an optional image). */
export type BiodataInput = Omit<Biodata, '_id' | 'imageUrl' | 'createdAt'>;

/** A local file picked with expo-image-picker / expo-document-picker. */
export type LocalFile = {
  uri: string;
  name: string;
  mimeType: string;
};

/** Mirrors the backend's CHAT_MESSAGE_TYPES. */
export type ChatMessageType = 'text' | 'image' | 'file' | 'voice' | 'sticker' | 'poll';

export type ChatAttachment = {
  url: string;
  name?: string;
  mimeType?: string;
  size?: number;
  width?: number;
  height?: number;
  durationMs?: number;
};

export type ChatReply = {
  messageId: string;
  senderPhone?: string;
  senderName?: string;
  type?: ChatMessageType;
  text: string;
};

export type ChatReaction = {
  phone: string;
  name?: string;
  emoji: string;
};

export type ChatPollOption = {
  id: string;
  text: string;
  voters: string[];
};

export type ChatPoll = {
  question: string;
  allowMultiple: boolean;
  options: ChatPollOption[];
};

export type ChatMessage = {
  _id: string;
  roomId: string;
  senderPhone: string;
  senderName?: string;
  type: ChatMessageType;
  /** For text messages the message itself; otherwise a caption or a summary like "📷 Photo". */
  text: string;
  attachment?: ChatAttachment;
  replyTo?: ChatReply;
  reactions?: ChatReaction[];
  poll?: ChatPoll;
  editedAt?: string;
  deleted?: boolean;
  createdAt?: string;
};

/** When a room member last had the chat open (drives read receipts). */
export type RoomRead = {
  phoneNumber: string;
  lastReadAt: string;
};

export type DmRoomPreview = {
  roomId: string;
  otherPhone: string;
  otherName: string;
  otherImageUrl?: string | null;
  lastMessage: string;
  lastMessageAt?: string | null;
};

/** GET /chat/unread. Rooms with nothing unread are absent from `rooms`. */
export type UnreadCounts = {
  total: number;
  rooms: Record<string, number>;
};

export type Presence = {
  lastSeenAt?: string | null;
  fullName?: string | null;
  imageUrl?: string | null;
};

export type Sticker = {
  id: string;
  previewUrl: string;
  url: string;
  width: number;
  height: number;
};

/** Who posted a job or is open to work. The number is only used to open a chat. */
export type CareerMember = {
  phoneNumber: string;
  fullName: string;
  imageUrl?: string | null;
  professionCategory?: string;
  placeOfWork?: string;
};

export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Volunteer'] as const;
export type JobType = (typeof JOB_TYPES)[number];

export type JobPost = {
  _id: string;
  title: string;
  organisation: string;
  location: string;
  jobType: JobType;
  description: string;
  howToApply?: string;
  createdAt: string;
  expiresAt: string;
  poster: CareerMember;
  isMine: boolean;
};

export type JobInput = Pick<JobPost, 'title' | 'organisation' | 'location' | 'jobType' | 'description'> & {
  howToApply?: string;
};

/** A member who is open to work. */
export type Seeker = {
  _id: string;
  headline?: string;
  expertise?: string;
  experience?: string;
  updatedAt?: string;
  member: CareerMember;
  isMe: boolean;
};

/** Your own open-to-work details. */
export type SeekerProfile = {
  lookingForRole: boolean;
  headline: string;
  expertise: string;
  experience: string;
};
