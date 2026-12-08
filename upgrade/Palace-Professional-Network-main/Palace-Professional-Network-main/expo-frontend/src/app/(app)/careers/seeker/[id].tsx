import { useLocalSearchParams } from 'expo-router';

import { SeekerDetail } from '@/components/careers/career-details';

export default function SeekerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SeekerDetail id={id} />;
}
