import { FormInput } from "@/components/FormInput";
import { PrimaryButton } from "@/components/PrimaryButton";
import {
  Colors,
  FontSize,
  FontWeight,
  globalStyles,
  Radius,
  Spacing,
} from "@/constant/theme";
import { useRoutines } from "@/hooks/exercises/useRoutines";
import { useAuth } from "@/provider/AuthProvider";
import {
  createPost,
  POST_MESSAGE_MAX_LENGTH,
  PostPhotoInput,
  validatePostPhoto,
} from "@/services/feed/PostService";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function CreatePostScreen() {
  const { session } = useAuth();
  const userUid = session?.user.id;
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { routines, loading: loadingRoutines } = useRoutines(userUid);

  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState<PostPhotoInput | null>(null);
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(
    null,
  );
  const [showRoutines, setShowRoutines] = useState(mode === "routine");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const didAutoOpenPhoto = useRef(false);

  const handlePickPhoto = useCallback(async () => {
    if (submitting) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission required",
        "Please allow photo library access to attach a photo.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const nextPhoto: PostPhotoInput = {
      uri: asset.uri,
      mimeType: asset.mimeType,
      fileSize: asset.fileSize,
    };

    const photoError = validatePostPhoto(nextPhoto);
    if (photoError) {
      setError(photoError);
      return;
    }

    setPhoto(nextPhoto);
    setError(null);
  }, [submitting]);

  useEffect(() => {
    if (mode === "photo" && !didAutoOpenPhoto.current) {
      didAutoOpenPhoto.current = true;
      handlePickPhoto();
    }
  }, [mode, handlePickPhoto]);

  const canPublish =
    Boolean(message.trim() || photo || selectedRoutineId) && !submitting;

  const handlePublish = async () => {
    if (!userUid || !canPublish) return;

    setSubmitting(true);
    setError(null);
    Keyboard.dismiss();

    try {
      const result = await createPost(userUid, {
        message,
        photo,
        routineId: selectedRoutineId,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.back();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={globalStyles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <FormInput
          label="Post"
          placeholder="Share your workout, progress, or thoughts..."
          value={message}
          onChangeText={(text) => {
            setMessage(text);
            if (error) setError(null);
          }}
          multiline
          maxLength={POST_MESSAGE_MAX_LENGTH}
          showCount
          autoCapitalize="sentences"
          editable={!submitting}
        />

        <View style={styles.attachRow}>
          <Pressable
            onPress={handlePickPhoto}
            disabled={submitting}
            style={({ pressed }) => [
              styles.attachButton,
              pressed && globalStyles.btnPressed,
            ]}
          >
            <Ionicons name="image-outline" size={18} color={Colors.text} />
            <Text style={styles.attachText}>
              {photo ? "Change photo" : "Add photo"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setShowRoutines((prev) => !prev)}
            disabled={submitting}
            style={({ pressed }) => [
              styles.attachButton,
              selectedRoutineId && styles.attachButtonActive,
              pressed && globalStyles.btnPressed,
            ]}
          >
            <Ionicons name="barbell-outline" size={18} color={Colors.text} />
            <Text style={styles.attachText}>
              {selectedRoutineId ? "Routine added" : "Add routine"}
            </Text>
          </Pressable>
        </View>

        {photo ? (
          <View style={styles.photoPreviewWrapper}>
            <Image
              source={{ uri: photo.uri }}
              style={styles.photoPreview}
              contentFit="cover"
            />
            <Pressable
              onPress={() => setPhoto(null)}
              disabled={submitting}
              hitSlop={8}
              style={styles.removePhotoButton}
            >
              <Ionicons name="close" size={14} color={Colors.text} />
            </Pressable>
          </View>
        ) : null}

        {showRoutines ? (
          <View style={[globalStyles.card, styles.routinesCard]}>
            <Text style={styles.routinesTitle}>Select a routine</Text>
            {loadingRoutines ? (
              <ActivityIndicator color={Colors.primary} />
            ) : routines.length === 0 ? (
              <Text style={globalStyles.bodyMuted}>
                You don&apos;t have any routines yet.
              </Text>
            ) : (
              <View style={styles.routinesList}>
                {routines.map((routine) => {
                  const selected = selectedRoutineId === routine.routine_id;
                  return (
                    <Pressable
                      key={routine.routine_id}
                      onPress={() =>
                        setSelectedRoutineId(
                          selected ? null : routine.routine_id,
                        )
                      }
                      style={({ pressed }) => [
                        styles.routineChip,
                        selected && styles.routineChipSelected,
                        pressed && globalStyles.btnPressed,
                      ]}
                    >
                      <Ionicons
                        name={selected ? "checkmark-circle" : "barbell-outline"}
                        size={16}
                        color={selected ? Colors.onPrimary : Colors.text}
                      />
                      <Text
                        style={[
                          styles.routineChipText,
                          selected && styles.routineChipTextSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {routine.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        ) : null}

        {error ? <Text style={globalStyles.bodyError}>{error}</Text> : null}

        <View style={styles.footer}>
          <PrimaryButton
            handlePress={handlePublish}
            buttonText="Publish post"
            loading={submitting}
            disabled={!canPublish}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },
  attachRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  attachButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm + 2,
  },
  attachButtonActive: {
    borderColor: Colors.primary,
  },
  attachText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.text,
  },
  photoPreviewWrapper: {
    position: "relative",
    alignSelf: "flex-start",
  },
  photoPreview: {
    width: 96,
    height: 96,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceInput,
  },
  removePhotoButton: {
    position: "absolute",
    top: Spacing.xs,
    right: Spacing.xs,
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    alignItems: "center",
    justifyContent: "center",
  },
  routinesCard: {
    gap: Spacing.md,
  },
  routinesTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  routinesList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  routineChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
  },
  routineChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  routineChipText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.text,
  },
  routineChipTextSelected: {
    color: Colors.onPrimary,
  },
  footer: {
    marginTop: Spacing.sm,
  },
});
