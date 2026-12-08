import { useLocalSearchParams } from 'expo-router';

import { JobDetail } from '@/components/careers/career-details';

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <JobDetail id={id} />;
}
