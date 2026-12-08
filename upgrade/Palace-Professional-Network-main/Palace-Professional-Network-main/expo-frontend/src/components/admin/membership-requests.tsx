import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import { useCSSVariable } from 'uniwind';

import { StatusMessage } from '@/components/status-message';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { adminApi } from '@/lib/api/endpoints';
import type { MembershipStatus, Registration } from '@/lib/api/types';
import { queryKeys } from '@/lib/query-client';

const TABS: { status: MembershipStatus; label: string }[] = [
  { status: 'pending', label: 'Pending' },
  { status: 'approved', label: 'Accepted' },
  { status: 'rejected', label: 'Declined' },
];

export function useRegistrations(status: MembershipStatus) {
  return useQuery({
    queryKey: queryKeys.registrations(status),
    queryFn: () => adminApi.registrations(status),
  });
}

function formatDate(iso?: string) {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * The membership admin's review queue: everyone who registered, with their
 * zone, department and proof of discipleship classes, to accept or decline.
 * Either way the member gets an SMS.
 */
export function MembershipRequests() {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<MembershipStatus>('pending');
  const list = useRegistrations(status);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await list.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row gap-2 px-4 pb-2 pt-3" accessibilityRole="tablist">
        {TABS.map((tab) => {
          const selected = tab.status === status;
          return (
            <Pressable
              key={tab.status}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => {
                void Haptics.selectionAsync();
                setStatus(tab.status);
              }}
              className={`h-10 flex-1 items-center justify-center rounded-full ${selected ? 'bg-primary' : 'bg-surface'}`}>
              <Text className={`text-[15px] font-semibold ${selected ? 'text-on-primary' : 'text-foreground'}`}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {list.isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : list.isError ? (
        <StatusMessage
          icon={{ ios: 'wifi.exclamationmark', android: 'cloud_off' }}
          title="Couldn't load registrations"
          message={list.error.message}
          actionTitle="Try Again"
          onAction={() => void list.refetch()}
        />
      ) : (
        <FlatList
          data={list.data}
          keyExtractor={(r) => r._id}
          renderItem={({ item }) => <RegistrationCard registration={item} />}
          contentContainerClassName="gap-3 px-4 pt-2"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          onRefresh={() => void refresh()}
          refreshing={refreshing}
          ListEmptyComponent={
            <StatusMessage
              icon={{ ios: 'tray', android: 'inbox' }}
              title={status === 'pending' ? 'No pending registrations' : 'Nothing here yet'}
              message={status === 'pending' ? 'New registrations will appear here for you to review.' : undefined}
            />
          }
        />
      )}
    </View>
  );
}

function RegistrationCard({ registration: r }: { registration: Registration }) {
  const queryClient = useQueryClient();
  const [accent, muted] = useCSSVariable(['--color-accent', '--color-muted']) as string[];
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const name = r.fullName || r.phoneNumber;

  const review = useMutation({
    mutationFn: (decision: 'approve' | 'reject') =>
      decision === 'approve' ? adminApi.approve(r.phoneNumber) : adminApi.reject(r.phoneNumber, reason.trim() || undefined),
    onSuccess: (result, decision) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const done = decision === 'approve' ? `${name} accepted` : `${name} declined`;
      if (result.smsSent) toast.success(done, { description: 'They have been sent an SMS.' });
      else toast.warning(done, { description: 'The SMS could not be sent.' });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'registrations'] });
    },
    onError: (error) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.error('Couldn’t save the decision', { description: error.message });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'registrations'] });
    },
  });

  const accept = () =>
    Alert.alert(`Accept ${name}?`, 'They will get an SMS and can then sign in with their phone number and PIN.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Accept', onPress: () => review.mutate('approve') },
    ]);

  const openProof = () => {
    if (r.discipleshipProof?.url) void WebBrowser.openBrowserAsync(r.discipleshipProof.url);
  };

  const submitted = formatDate(r.createdAt);
  const reviewed = formatDate(r.reviewedAt);

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4" style={{ borderCurve: 'continuous' }}>
      <View className="gap-0.5">
        <Text selectable className="text-[17px] font-semibold text-foreground">
          {name}
        </Text>
        <Text selectable className="text-[15px] text-accent">
          {r.phoneNumber}
        </Text>
      </View>
      <View className="gap-1.5">
        <Detail label="Zone" value={r.zone} />
        <Detail label="Department" value={r.department} />
        {submitted ? <Detail label="Registered" value={submitted} /> : null}
        {r.status !== 'pending' && reviewed ? (
          <Detail label={r.status === 'approved' ? 'Accepted' : 'Declined'} value={reviewed} />
        ) : null}
        {r.rejectionReason ? <Detail label="Reason" value={r.rejectionReason} /> : null}
      </View>
      {r.discipleshipProof?.url ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Open proof of discipleship classes, ${r.discipleshipProof.name}`}
          onPress={openProof}
          className="flex-row items-center gap-3 rounded-xl bg-background px-3 py-3 active:opacity-70">
          <Icon name={{ ios: 'doc.text.fill', android: 'description' }} size={22} color={accent} />
          <View className="flex-1">
            <Text className="text-[15px] font-medium text-foreground">Proof of discipleship classes</Text>
            <Text className="text-sm text-muted" numberOfLines={1}>
              {r.discipleshipProof.name}
            </Text>
          </View>
          <Icon name={{ ios: 'arrow.up.right.square', android: 'open_in_new' }} size={18} color={muted} />
        </Pressable>
      ) : (
        <Text className="text-sm text-muted">No proof attached.</Text>
      )}

      {r.status === 'pending' ? (
        declining ? (
          <View className="gap-3">
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Reason (optional, included in the SMS)"
              placeholderTextColor={muted}
              maxLength={300}
              multiline
              accessibilityLabel="Reason for declining"
              className="min-h-20 rounded-xl border border-border bg-background px-3 py-2.5 text-base text-foreground"
              style={{ textAlignVertical: 'top' }}
            />
            <View className="flex-row gap-2">
              <Button
                title="Cancel"
                variant="secondary"
                disabled={review.isPending}
                onPress={() => setDeclining(false)}
                className="flex-1"
              />
              <Button
                title="Decline"
                variant="destructive"
                loading={review.isPending}
                onPress={() => review.mutate('reject')}
                className="flex-1"
              />
            </View>
          </View>
        ) : (
          <View className="flex-row gap-2">
            <Button
              title="Decline"
              variant="secondary"
              disabled={review.isPending}
              onPress={() => setDeclining(true)}
              className="flex-1"
            />
            <Button title="Accept" loading={review.isPending} onPress={accept} className="flex-1" />
          </View>
        )
      ) : null}
    </View>
  );
}

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <View className="flex-row gap-2">
      <Text className="w-28 text-[15px] text-muted">{label}</Text>
      <Text selectable className="flex-1 text-[15px] text-foreground">
        {value || '—'}
      </Text>
    </View>
  );
}
