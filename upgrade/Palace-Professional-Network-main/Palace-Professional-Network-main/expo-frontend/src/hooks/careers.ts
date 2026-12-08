import { useQuery } from '@tanstack/react-query';

import { careersApi } from '@/lib/api/endpoints';
import { queryKeys } from '@/lib/query-client';

export function useJobs() {
  return useQuery({ queryKey: queryKeys.jobs, queryFn: careersApi.jobs });
}

export function useSeekers() {
  return useQuery({ queryKey: queryKeys.seekers, queryFn: careersApi.seekers });
}

export function useMySeeker() {
  return useQuery({ queryKey: queryKeys.mySeeker, queryFn: careersApi.mySeeker });
}

/** "today", "yesterday", "3 days ago", or a date for anything older than a month. */
export function postedAgo(iso?: string) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 31) return `${days} days ago`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
