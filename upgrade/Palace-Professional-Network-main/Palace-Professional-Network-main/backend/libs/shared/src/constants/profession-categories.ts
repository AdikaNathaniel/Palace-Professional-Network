export const AGE_RANGES = [
  '18-25',
  '26-35',
  '36-45',
  '46-59',
  '60-70',
  'Above 70',
] as const;

export const GENDERS = ['Male', 'Female'] as const;

export const MARITAL_STATUSES = [
  'Single',
  'Married',
  'Divorced',
  'Widowed',
] as const;

export const PROFESSION_CATEGORIES = [
  'Non-Governmental Organisation Professionals (Project Officers, Consultants, etc)',
  'Engineers and Architects',
  'Healthcare Professionals',
  'Lawyers and Legal Professionals (paralegals, legal clerks, administrative officers etc.)',
  'ICT and Technology Professionals',
  'Administrative Professionals (procurement officers, supply chain, logistics, secretaries, marketers, etc)',
  'Accountants and Financial Professionals (Bankers, tellers, insurance, investment, tax officers, etc)',
  'Hospitality Professionals',
  'Teachers and Educators',
  'Service Professionals (Military, Police, Immigration, Navy, Fire Service and Customer Officers)',
  'Media and Communication Professionals',
  'Businessmen and Women (Artisans/Vendors)',
] as const;

export const PROFESSION_SUB_CATEGORIES = {
  Artisans: [
    'Carpenters',
    'Masons and Builders',
    'Electricians',
    'Plumbers',
    'Welders and Fabricators',
    'Tailors/Dressmakers/Fashion Designers',
    'Hairdressers and Barbers',
    'Farmers and Agribusiness Operators',
    'Mechanics and Auto Technicians',
    'Craftsmen and Craftswomen',
  ],
  Vendors: [
    'Event Planners (Décor, Caterers, photographers, etc.)',
    'Beauty and Personal Care Service Providers',
    'Traders and Market Women/Men',
    'Retail Shop Owners',
    'Wholesalers and Distributors',
    'Street Vendors and Hawkers',
    'Transport Service Providers',
  ],
} as const;

export const ALL_SUB_CATEGORIES = [
  ...PROFESSION_SUB_CATEGORIES.Artisans,
  ...PROFESSION_SUB_CATEGORIES.Vendors,
];

export const BIODATA_TCP_PATTERNS = {
  CREATE: 'biodata.create',
  FIND_ALL: 'biodata.findAll',
  FIND_BY_PHONE: 'biodata.findByPhone',
  OPTIONS: 'biodata.options',
} as const;

export const AUTH_TCP_PATTERNS = {
  REGISTER: 'auth.register',
  LOGIN: 'auth.login',
  CHANGE_PIN: 'auth.changePin',
  ME: 'auth.me',
  LIST_REGISTRATIONS: 'auth.listRegistrations',
  REVIEW_REGISTRATION: 'auth.reviewRegistration',
} as const;

/// New members wait as `pending` until the membership admin accepts or
/// declines them. Accounts from before the review step have no status and
/// count as approved.
export const MEMBERSHIP_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

/// The membership admin who reviews registrations (Ofoli Anang). The account
/// is created - or promoted - with DEFAULT_PIN when the service starts, and
/// must change that PIN on first sign-in.
export const MEMBERSHIP_ADMIN = {
  phoneNumber: '0242329515',
  fullName: 'Ofoli Anang',
} as const;

export const DEFAULT_PIN = '1111';
