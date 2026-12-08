import { useLocalSearchParams } from 'expo-router';

import { GroupMembers } from '@/components/chat/group-members';

/** Everyone in a profession group chat. */
export default function GroupMembersScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  return <GroupMembers category={category} />;
}
