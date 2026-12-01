import { ProfileView } from "@/components/profile/ProfileView";
import { useLocalSearchParams } from "expo-router";

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <ProfileView userId={id} />;
}
