import { ProfileView } from "@/components/profile/ProfileView";
import {
  Colors,
  FontSize,
  FontWeight,
  globalStyles,
  Radius,
  Spacing,
} from "@/constant/theme";
import { useAuth } from "@/provider/AuthProvider";
import { logoutService } from "@/services/auth/LogoutService";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Href, router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function ProfileScreen() {
  const { session } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleEditProfile = () => {
    router.push("/profile/edit" as Href);
  };

  const handleLogout = () => {
    if (loggingOut) return;

    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          setLoggingOut(true);
          const result = await logoutService();
          if (!result.ok) {
            setLoggingOut(false);
            Alert.alert("Error", result.error);
          }
        },
      },
    ]);
  };

  return (
    <ProfileView
      userId={session?.user.id}
      headerActions={
        <View style={styles.topBar}>
          <Pressable
            onPress={handleEditProfile}
            disabled={loggingOut}
            hitSlop={8}
            style={({ pressed }) => [
              styles.editButton,
              pressed && globalStyles.btnPressed,
            ]}
          >
            <Ionicons name="create-outline" size={16} color={Colors.text} />
            <Text style={styles.editButtonText}>Edit profile</Text>
          </Pressable>

          <Pressable
            onPress={handleLogout}
            disabled={loggingOut}
            hitSlop={8}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && globalStyles.btnPressed,
              loggingOut && styles.buttonDisabled,
            ]}
          >
            {loggingOut ? (
              <ActivityIndicator size="small" color={Colors.danger} />
            ) : (
              <Ionicons name="log-out-outline" size={16} color={Colors.danger} />
            )}
            <Text style={styles.logoutButtonText}>Log out</Text>
          </Pressable>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
  },
  editButtonText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.text,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
  },
  logoutButtonText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.danger,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
