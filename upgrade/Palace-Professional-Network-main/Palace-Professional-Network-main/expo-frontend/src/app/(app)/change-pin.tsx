import { useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useEffect } from 'react';
import { BackHandler } from 'react-native';

import { ChangePinForm } from '@/components/account/change-pin-form';

/** `?required=1`: signed in with a default PIN, so there's no way out but a new PIN. */
export default function ChangePinScreen() {
  const required = useLocalSearchParams<{ required?: string }>().required === '1';

  useEffect(() => {
    if (!required) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [required]);

  return (
    <>
      {required ? (
        <Stack.Screen
          options={{
            title: 'Set a New PIN',
            headerBackVisible: false,
            headerLeft: () => null,
            gestureEnabled: false,
          }}
        />
      ) : null}
      <ChangePinForm required={required} />
    </>
  );
}
