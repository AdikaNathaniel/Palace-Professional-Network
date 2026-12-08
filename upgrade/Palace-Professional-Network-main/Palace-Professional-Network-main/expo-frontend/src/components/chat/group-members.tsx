import { Stack } from 'expo-router/stack';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MemberRow } from '@/components/directory/member-items';
import { StatusMessage } from '@/components/status-message';
import { useDirectory } from '@/hooks/queries';
import { professionShortLabel } from '@/lib/chat/rooms';
import { useSession } from '@/stores/session';

/**
 * A profession group chat is open to everyone in that profession, so its
 * members are the directory entries in the category: you first, then A–Z.
 * Tap a member for their profile; long-press to Message or Call.
 */
export function GroupMembers({ category }: { category: string }) {
  const myPhone = useSession((s) => s.session?.phoneNumber);
  const directory = useDirectory();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const members = useMemo(
    () =>
      (directory.data ?? [])
        .filter((b) => b.professionCategory === category)
        .sort((a, b) => {
          if (a.phoneNumber === myPhone) return -1;
          if (b.phoneNumber === myPhone) return 1;
          return a.fullName.localeCompare(b.fullName);
        }),
    [directory.data, category, myPhone],
  );

  const refresh = async () => {
    setRefreshing(true);
    try {
      await directory.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const count = `${members.length} ${members.length === 1 ? 'member' : 'members'}`;

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: 'Group Members' }} />
      {directory.isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : directory.isError && !directory.data ? (
        <StatusMessage
          icon={{ ios: 'wifi.exclamationmark', android: 'cloud_off' }}
          title="Couldn't load members"
          message="Check your connection and try again."
          actionTitle="Try Again"
          onAction={() => void directory.refetch()}
        />
      ) : (
        <FlatList
          data={members}
          keyExtractor={(m) => m._id ?? m.phoneNumber}
          renderItem={({ item }) => <MemberRow member={item} isMe={item.phoneNumber === myPhone} />}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          onRefresh={() => void refresh()}
          refreshing={refreshing}
          ListHeaderComponent={
            <View className="gap-0.5 px-4 pb-2 pt-4">
              <Text selectable className="text-xl font-bold text-foreground">
                {professionShortLabel(category)}
              </Text>
              <Text className="text-sm text-muted">{count}</Text>
            </View>
          }
          ListEmptyComponent={
            <StatusMessage icon={{ ios: 'person.3', android: 'groups' }} title="No members yet" />
          }
        />
      )}
    </View>
  );
}
