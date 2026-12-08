import { Link } from 'expo-router';
import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/ui/icon';
import { postedAgo } from '@/hooks/careers';
import type { JobPost, Seeker } from '@/lib/api/types';
import { professionShortLabel } from '@/lib/chat/rooms';

/** A small rounded label, e.g. the job type. */
export function Chip({ label }: { label: string }) {
  return (
    <View className="self-start rounded-full bg-primary-soft px-2.5 py-1">
      <Text className="text-xs font-semibold text-accent">{label}</Text>
    </View>
  );
}

export const JobCard = memo(function JobCard({ job }: { job: JobPost }) {
  const muted = useCSSVariable('--color-muted') as string;
  return (
    <Link href={{ pathname: '/careers/job/[id]', params: { id: job._id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${job.title} at ${job.organisation}, ${job.location}. ${job.jobType}. Posted ${postedAgo(job.createdAt)} by ${job.poster.fullName}.`}
        className="gap-2.5 rounded-2xl border border-border bg-surface p-4 active:opacity-70"
        style={{ borderCurve: 'continuous' }}>
        <View className="gap-1">
          <Text className="text-[17px] font-semibold text-foreground" numberOfLines={2}>
            {job.title}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <Icon name={{ ios: 'building.2', android: 'business' }} size={14} color={muted} />
            <Text className="shrink text-[15px] text-foreground" numberOfLines={1}>
              {job.organisation}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Icon name={{ ios: 'mappin.and.ellipse', android: 'location_on' }} size={14} color={muted} />
            <Text className="shrink text-sm text-muted" numberOfLines={1}>
              {job.location}
            </Text>
          </View>
        </View>
        <Chip label={job.jobType} />
        <Text className="text-[15px] text-foreground" numberOfLines={3}>
          {job.description}
        </Text>
        <View className="flex-row items-center gap-2 border-t border-border pt-2.5">
          <Avatar name={job.poster.fullName} imageUrl={job.poster.imageUrl} size={24} />
          <Text className="flex-1 text-[13px] text-muted" numberOfLines={1}>
            {job.isMine ? 'Posted by you' : `Posted by ${job.poster.fullName}`} · {postedAgo(job.createdAt)}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
});

export const SeekerCard = memo(function SeekerCard({ seeker }: { seeker: Seeker }) {
  const { member } = seeker;
  const profession = member.professionCategory ? professionShortLabel(member.professionCategory) : null;
  return (
    <Link href={{ pathname: '/careers/seeker/[id]', params: { id: seeker._id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${member.fullName}${seeker.isMe ? ' (you)' : ''}, open to work. ${seeker.headline ?? ''}`}
        className="gap-2.5 rounded-2xl border border-border bg-surface p-4 active:opacity-70"
        style={{ borderCurve: 'continuous' }}>
        <View className="flex-row items-center gap-3">
          <Avatar name={member.fullName} imageUrl={member.imageUrl} size={48} />
          <View className="flex-1 gap-0.5">
            <Text className="text-[17px] font-semibold text-foreground" numberOfLines={1}>
              {member.fullName}
              {seeker.isMe ? ' (you)' : ''}
            </Text>
            {seeker.headline ? (
              <Text className="text-[15px] text-accent" numberOfLines={1}>
                {seeker.headline}
              </Text>
            ) : profession ? (
              <Text className="text-[15px] text-accent" numberOfLines={1}>
                {profession}
              </Text>
            ) : null}
          </View>
          <Chip label="Open to work" />
        </View>
        {seeker.expertise ? (
          <Text className="text-[15px] text-foreground" numberOfLines={3}>
            {seeker.expertise}
          </Text>
        ) : null}
      </Pressable>
    </Link>
  );
});
