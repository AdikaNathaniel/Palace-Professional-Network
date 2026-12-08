import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Android draws edge to edge, and the Compose lists (FieldGroup) don't leave
 * room for the system navigation bar, so their last rows ended up under the
 * back / home buttons. Pad the screen by the bar's height there; iOS lists
 * already inset themselves.
 */
export function useSystemBarInset() {
  const { bottom } = useSafeAreaInsets();
  return process.env.EXPO_OS === 'android' ? bottom : 0;
}
