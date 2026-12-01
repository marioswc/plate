import { CommentItem } from "@/components/feed/CommentItem";
import {
  Colors,
  FontSize,
  FontWeight,
  globalStyles,
  Radius,
  Spacing,
} from "@/constant/theme";
import { usePostComments } from "@/hooks/feed/usePostComments";
import { useAuth } from "@/provider/AuthProvider";
import { COMMENT_MAX_LENGTH } from "@/services/feed/CommentService";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Href, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export default function CommentsScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const { session } = useAuth();
  const userId = session?.user.id;

  const {
    comments,
    loading,
    submitting,
    error,
    refetch,
    addComment,
    removeComment,
  } = usePostComments(postId, userId);

  const [text, setText] = useState("");
  const canSend = text.trim().length > 0 && !submitting;

  const handleSend = async () => {
    if (!canSend) return;

    const ok = await addComment(text);
    if (ok) {
      setText("");
    }
  };

  const handleDelete = (commentId: string) => {
    Alert.alert(
      "Delete comment",
      "Are you sure you want to delete this comment?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => removeComment(commentId),
        },
      ],
    );
  };

  const handleOpenProfile = (authorId: string) => {
    if (authorId === userId) {
      router.push("/profile" as Href);
      return;
    }
    router.push({
      pathname: "/feed/user/[id]",
      params: { id: authorId },
    } as Href);
  };

  return (
    <KeyboardAvoidingView
      style={globalStyles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <FlatList
        data={comments}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={loading && comments.length > 0}
            onRefresh={refetch}
            tintColor={Colors.primary}
          />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          loading ? (
            <View style={[globalStyles.center, styles.emptyState]}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : error ? (
            <View style={[globalStyles.card, styles.emptyCard]}>
              <Text style={globalStyles.bodyError}>{error}</Text>
            </View>
          ) : (
            <View style={[globalStyles.card, styles.emptyCard]}>
              <Ionicons
                name="chatbubble-outline"
                size={28}
                color={Colors.textSecondary}
              />
              <Text style={styles.emptyTitle}>No comments yet</Text>
              <Text style={[globalStyles.bodyMuted, styles.emptyText]}>
                Be the first to leave a comment on this post.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <CommentItem
            comment={item}
            isOwnComment={item.authorId === userId}
            onPressAuthor={handleOpenProfile}
            onDelete={handleDelete}
          />
        )}
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="Write a comment..."
          placeholderTextColor={Colors.textSecondary}
          maxLength={COMMENT_MAX_LENGTH}
          multiline
          editable={!submitting}
        />

        <Pressable
          onPress={handleSend}
          disabled={!canSend}
          hitSlop={8}
          style={({ pressed }) => [
            styles.sendButton,
            !canSend && styles.sendButtonDisabled,
            pressed && canSend && globalStyles.btnPressed,
          ]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={Colors.onPrimary} />
          ) : (
            <Ionicons name="send" size={16} color={Colors.onPrimary} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyState: {
    paddingVertical: Spacing.xxxl,
  },
  emptyCard: {
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.xxl,
  },
  emptyTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  emptyText: {
    textAlign: "center",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    color: Colors.text,
    fontSize: FontSize.md,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
});
