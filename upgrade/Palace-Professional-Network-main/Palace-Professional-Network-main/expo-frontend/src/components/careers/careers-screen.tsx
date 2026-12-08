import * as Haptics from 'expo-haptics';
import { Link, router } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { JobCard, SeekerCard } from '@/components/careers/career-cards';
import { StatusMessage } from '@/components/status-message';
import { Icon } from '@/components/ui/icon';
import { useJobs, useMySeeker, useSeekers } from '@/hooks/careers';

type View_ = 'jobs' | 'seekers';

/**
 * The Careers tab: openings members have posted, and members who are open
 * to work. Members only; nobody's phone number is shown.
 */
export function CareersScreen() {
  const [view, setView] = useState<View_>('jobs');
  const jobs = useJobs();
  const seekers = useSeekers();
  const [refreshing, setRefreshing] = useState(false);
  const accent = useCSSVariable('--color-accent') as string;

  const active = view === 'jobs' ? jobs : seekers;
  const refresh = async () => {
    setRefreshing(true);
    try {
      await active.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const segments = (
    <View className="flex-row gap-2 pb-1 pt-2" accessibilityRole="tablist">
      {(
        [
          { key: 'jobs', label: 'Jobs' },
          { key: 'seekers', label: 'Open to Work' },
        ] as const
      ).map((tab) => {
        const selected = tab.key === view;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              void Haptics.selectionAsync();
              setView(tab.key);
            }}
            className={`h-10 flex-1 items-center justify-center rounded-full ${selected ? 'bg-primary' : 'bg-surface'}`}>
            <Text className={`text-[15px] font-semibold ${selected ? 'text-on-primary' : 'text-foreground'}`}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const header = (
    <View className="gap-3 pb-1">
      {segments}
      {view === 'jobs' ? (
        <ActionCard
          icon={{ ios: 'plus.circle.fill', android: 'add_circle' }}
          title="Post a Job"
          subtitle="Share an opening with the network"
          href="/careers/new-job"
        />
      ) : (
        <MyStatusCard />
      )}
    </View>
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Post a job"
              hitSlop={8}
              onPress={() => router.push('/careers/new-job')}
              className="size-10 items-center justify-center rounded-full active:opacity-60">
              <Icon name={{ ios: 'plus', android: 'add' }} size={26} color={accent} />
            </Pressable>
          ),
        }}
      />
      {active.isPending ? (
        <View className="flex-1 bg-background px-4">
          {header}
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator />
          </View>
        </View>
      ) : active.isError && !active.data ? (
        <View className="flex-1 bg-background px-4">
          {header}
          <StatusMessage
            icon={{ ios: 'wifi.exclamationmark', android: 'cloud_off' }}
            title="Couldn't load Careers"
            message={active.error.message}
            actionTitle="Try Again"
            onAction={() => void active.refetch()}
          />
        </View>
      ) : view === 'jobs' ? (
        <FlatList
          key="jobs"
          data={jobs.data}
          keyExtractor={(j) => j._id}
          renderItem={({ item }) => <JobCard job={item} />}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <StatusMessage
              icon={{ ios: 'briefcase', android: 'work' }}
              title="No jobs posted yet"
              message="Know of an opening? Post it so members can apply."
            />
          }
          contentInsetAdjustmentBehavior="automatic"
          contentContainerClassName="gap-3 px-4 pb-8"
          className="flex-1 bg-background"
          refreshing={refreshing}
          onRefresh={() => void refresh()}
        />
      ) : (
        <FlatList
          key="seekers"
          data={seekers.data}
          keyExtractor={(s) => s._id}
          renderItem={({ item }) => <SeekerCard seeker={item} />}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <StatusMessage
              icon={{ ios: 'person.crop.circle.badge.questionmark', android: 'person_search' }}
              title="Nobody is open to work yet"
              message="Members looking for a role will appear here."
            />
          }
          contentInsetAdjustmentBehavior="automatic"
          contentContainerClassName="gap-3 px-4 pb-8"
          className="flex-1 bg-background"
          refreshing={refreshing}
          onRefresh={() => void refresh()}
        />
      )}
    </>
  );
}

function ActionCard({
  icon,
  title,
  subtitle,
  href,
}: {
  icon: React.ComponentProps<typeof Icon>['name'];
  title: string;
  subtitle: string;
  href: '/careers/new-job' | '/careers/open-to-work';
}) {
  const primary = useCSSVariable('--color-primary') as string;
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${subtitle}`}
        className="flex-row items-center gap-3 rounded-2xl border border-primary-soft bg-surface p-4 active:opacity-70"
        style={{ borderCurve: 'continuous' }}>
        <View className="size-11 items-center justify-center rounded-full bg-primary">
          <Icon name={icon} size={22} color="#ffffff" />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-foreground">{title}</Text>
          <Text className="text-sm text-muted">{subtitle}</Text>
        </View>
        <Icon name={{ ios: 'chevron.right', android: 'chevron_right' }} size={14} color={primary} />
      </Pressable>
    </Link>
  );
}

/** Your own open-to-work status, and the way to set or change it. */
function MyStatusCard() {
  const mine = useMySeeker();
  const looking = !!mine.data?.lookingForRole;
  return (
    <ActionCard
      icon={
        looking
          ? { ios: 'checkmark.seal.fill', android: 'verified' }
          : { ios: 'person.crop.circle.badge.plus', android: 'person_add' }
      }
      title={looking ? 'You’re open to work' : 'I’m looking for a role'}
      subtitle={
        looking
          ? 'Members can see your expertise and experience. Tap to edit.'
          : 'Tell members about your expertise and experience'
      }
      href="/careers/open-to-work"
    />
  );
}
