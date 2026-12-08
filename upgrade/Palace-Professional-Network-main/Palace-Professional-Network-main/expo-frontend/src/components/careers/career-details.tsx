import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';

import { Avatar } from '@/components/avatar';
import { Chip } from '@/components/careers/career-cards';
import { StatusMessage } from '@/components/status-message';
import { Button } from '@/components/ui/button';
import { postedAgo, useJobs, useSeekers } from '@/hooks/careers';
import { careersApi } from '@/lib/api/endpoints';
import type { CareerMember } from '@/lib/api/types';
import { professionShortLabel } from '@/lib/chat/rooms';
import { openDirectMessage } from '@/lib/chat/navigation';
import { queryKeys } from '@/lib/query-client';
import { useSession } from '@/stores/session';

function Section({ title, body }: { title: string; body?: string }) {
  if (!body) return null;
  return (
    <View className="gap-1.5">
      <Text accessibilityRole="header" className="text-[13px] font-medium uppercase text-muted">
        {title}
      </Text>
      <Text selectable className="text-base leading-6 text-foreground">
        {body}
      </Text>
    </View>
  );
}

/** Name, photo and profession; never the phone number. */
function MemberRow({ member, label }: { member: CareerMember; label: string }) {
  const profession = member.professionCategory ? professionShortLabel(member.professionCategory) : null;
  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-surface p-3" style={{ borderCurve: 'continuous' }}>
      <Avatar name={member.fullName} imageUrl={member.imageUrl} size={44} />
      <View className="flex-1 gap-0.5">
        <Text className="text-xs uppercase text-muted">{label}</Text>
        <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
          {member.fullName}
        </Text>
        {profession ? (
          <Text className="text-sm text-accent" numberOfLines={1}>
            {profession}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Missing({ what, loading }: { what: string; loading: boolean }) {
  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }
  return (
    <View className="flex-1 bg-background">
      <StatusMessage
        icon={{ ios: 'questionmark.circle', android: 'help' }}
        title={`This ${what} is no longer available`}
        actionTitle="Go Back"
        onAction={() => router.back()}
      />
    </View>
  );
}

export function JobDetail({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const isAdmin = useSession((s) => s.session?.role === 'admin');
  const jobs = useJobs();
  const job = jobs.data?.find((j) => j._id === id);

  const remove = useMutation({
    mutationFn: () => careersApi.deleteJob(id),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.success('Job post removed');
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs });
      router.back();
    },
    onError: (error) => toast.error('Couldn’t remove the post', { description: error.message }),
  });

  if (!job) return <Missing what="job" loading={jobs.isPending} />;

  const canRemove = job.isMine || isAdmin;
  const confirmRemove = () =>
    Alert.alert('Remove this job post?', 'Members will no longer see it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => remove.mutate() },
    ]);

  return (
    <>
      <Stack.Screen options={{ title: 'Job' }} />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-6 p-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View className="gap-2">
          <Text selectable accessibilityRole="header" className="text-2xl font-bold text-foreground">
            {job.title}
          </Text>
          <Text selectable className="text-base text-foreground">
            {job.organisation} · {job.location}
          </Text>
          <View className="flex-row items-center gap-2">
            <Chip label={job.jobType} />
            <Text className="text-sm text-muted">Posted {postedAgo(job.createdAt)}</Text>
          </View>
        </View>
        <Section title="About the role" body={job.description} />
        <Section title="How to apply" body={job.howToApply} />
        <MemberRow member={job.poster} label={job.isMine ? 'Posted by you' : 'Posted by'} />
        {job.isMine ? null : (
          <Button
            title={`Message ${job.poster.fullName.split(' ')[0]}`}
            onPress={() =>
              openDirectMessage(job.poster.phoneNumber, {
                title: job.poster.fullName,
                imageUrl: job.poster.imageUrl,
              })
            }
          />
        )}
        {canRemove ? (
          <Button
            title="Remove Job Post"
            variant="destructive"
            loading={remove.isPending}
            onPress={confirmRemove}
          />
        ) : null}
      </ScrollView>
    </>
  );
}

export function SeekerDetail({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const seekers = useSeekers();
  const seeker = seekers.data?.find((s) => s._id === id);

  if (!seeker) return <Missing what="member" loading={seekers.isPending} />;
  const { member } = seeker;

  return (
    <>
      <Stack.Screen options={{ title: 'Open to Work' }} />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-6 p-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View className="items-center gap-2">
          <Avatar name={member.fullName} imageUrl={member.imageUrl} size={96} />
          <Text selectable accessibilityRole="header" className="text-center text-2xl font-bold text-foreground">
            {member.fullName}
            {seeker.isMe ? ' (you)' : ''}
          </Text>
          {seeker.headline ? (
            <Text selectable className="text-center text-base font-medium text-accent">
              {seeker.headline}
            </Text>
          ) : null}
          <Chip label="Open to work" />
        </View>
        <Section title="Expertise" body={seeker.expertise} />
        <Section title="Work experience" body={seeker.experience} />
        {seeker.isMe ? (
          <Button title="Edit My Details" variant="secondary" onPress={() => router.push('/careers/open-to-work')} />
        ) : (
          <Button
            title={`Message ${member.fullName.split(' ')[0]}`}
            onPress={() =>
              openDirectMessage(member.phoneNumber, { title: member.fullName, imageUrl: member.imageUrl })
            }
          />
        )}
      </ScrollView>
    </>
  );
}
