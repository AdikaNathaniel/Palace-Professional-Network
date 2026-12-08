export const CAREERS_TCP_PATTERNS = {
  LIST_JOBS: 'careers.listJobs',
  CREATE_JOB: 'careers.createJob',
  DELETE_JOB: 'careers.deleteJob',
  LIST_SEEKERS: 'careers.listSeekers',
  MY_SEEKER: 'careers.mySeeker',
  SAVE_SEEKER: 'careers.saveSeeker',
} as const;

export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Volunteer'] as const;

/// Job posts drop off the Careers tab this long after they're posted.
export const JOB_POST_DAYS = 60;
