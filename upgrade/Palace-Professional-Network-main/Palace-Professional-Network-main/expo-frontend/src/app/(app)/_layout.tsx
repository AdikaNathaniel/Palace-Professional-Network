import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { useMyBiodata } from '@/hooks/queries';
import { useChatInbox } from '@/hooks/use-chat-inbox';
import { authApi } from '@/lib/api/endpoints';
import { startPush } from '@/lib/push';
import { queryKeys } from '@/lib/query-client';
import { useSession } from '@/stores/session';

export const unstable_settings = { initialRouteName: '(tabs)' };

/**
 * Members only appear in the directory once they've submitted the biodata
 * form, so anyone without a record is sent to it on every app start until
 * they fill it in. Brand-new accounts skip the reminder and go straight there.
 */
function useBiodataPrompt() {
  const justRegistered = useSession((s) => s.justRegistered);
  const clearJustRegistered = useSession((s) => s.clearJustRegistered);
  const mustChangePin = useSession((s) => !!s.session?.mustChangePin);
  const { data: mine, isSuccess } = useMyBiodata();
  const prompted = useRef(false);

  useEffect(() => {
    // A new PIN comes first (see useAccountSync).
    if (prompted.current || mustChangePin) return;
    if (justRegistered) {
      prompted.current = true;
      clearJustRegistered();
      router.push('/biodata-form');
      return;
    }
    // Network/session problems are surfaced by the screens themselves.
    if (!isSuccess || mine) return;
    prompted.current = true;
    Alert.alert(
      'Complete your profile',
      'Please fill in the biodata form. Other members will only see you in the Professional Directory after you submit it.',
      [{ text: 'Fill it in now', onPress: () => router.push('/biodata-form') }],
    );
  }, [justRegistered, clearJustRegistered, isSuccess, mine, mustChangePin]);
}

/**
 * Picks up account changes made after sign-in (being made membership admin,
 * a PIN reset), and sends anyone still on a default PIN to choose a new one.
 */
function useAccountSync() {
  const mustChangePin = useSession((s) => !!s.session?.mustChangePin);
  const updateAccount = useSession((s) => s.updateAccount);
  const { data } = useQuery({ queryKey: queryKeys.account, queryFn: authApi.me, retry: false });
  const sent = useRef(false);

  useEffect(() => {
    if (data) void updateAccount({ role: data.role ?? null, mustChangePin: !!data.mustChangePin });
  }, [data, updateAccount]);

  useEffect(() => {
    if (!mustChangePin) {
      sent.current = false;
      return;
    }
    if (sent.current) return;
    sent.current = true;
    router.push({ pathname: '/change-pin', params: { required: '1' } });
  }, [mustChangePin]);
}

export default function AppLayout() {
  const surface = useCSSVariable('--color-surface') as string;
  useAccountSync();
  useBiodataPrompt();
  useChatInbox();
  // Registers this phone for chat notifications once signed in.
  useEffect(() => {
    void startPush();
  }, []);

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="chat/[roomId]" options={{ title: 'Chat' }} />
      <Stack.Screen name="chat/members" options={{ title: 'Group Members' }} />
      <Stack.Screen
        name="chat/photo"
        options={{
          presentation: 'transparentModal',
          animation: 'fade',
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen
        name="chat/stickers"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: [0.6, 1],
          sheetGrabberVisible: true,
          headerShown: false,
        }}
      />
      <Stack.Screen name="member/[id]" options={{ title: 'Member' }} />
      <Stack.Screen
        name="leader/[id]"
        options={{
          presentation: 'formSheet',
          // Room for the photo and actions; long bios pull up to full height.
          sheetAllowedDetents: [0.6, 1],
          sheetGrabberVisible: true,
          sheetCornerRadius: 24,
          headerShown: false,
          contentStyle: { backgroundColor: surface },
        }}
      />
      <Stack.Screen name="account" options={{ title: 'Account' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      <Stack.Screen name="change-pin" options={{ title: 'Change PIN' }} />
      <Stack.Screen name="membership-requests" options={{ title: 'Membership Requests' }} />
      <Stack.Screen name="careers/new-job" options={{ title: 'Post a Job' }} />
      <Stack.Screen name="careers/open-to-work" options={{ title: 'Open to Work' }} />
      <Stack.Screen name="careers/job/[id]" options={{ title: 'Job' }} />
      <Stack.Screen name="careers/seeker/[id]" options={{ title: 'Open to Work' }} />
      <Stack.Screen name="privacy" options={{ title: 'Privacy Policy' }} />
      <Stack.Screen name="delete-account" options={{ title: 'Delete Account' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Stack.Screen name="presentation" options={{ title: 'Palace Professional Network' }} />
      {/* Its own stack (biodata-form/_layout.tsx) draws the header. */}
      <Stack.Screen name="biodata-form" options={{ presentation: 'modal', headerShown: false }} />
    </Stack>
  );
}
