import {
  Colors,
  FontSize,
  FontWeight,
  globalStyles,
  Radius,
  Spacing,
} from "@/constant/theme";
import { PostComment } from "@/services/feed/CommentService";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";

const noProfilePicture = require("@/assets/images/no-profile-picture.jpeg");

interface CommentItemProps {
  comment: PostComment;
  isOwnComment?: boolean;
  onPressAuthor?: (authorId: string) => void;
  onDelete?: (commentId: string) => void;
}

export function CommentItem({
  comment,
  isOwnComment = false,
  onPressAuthor,
  onDelete,
}: CommentItemProps) {
  return (
    <View style={[globalStyles.card, styles.card]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => onPressAuthor?.(comment.authorId)}
          disabled={!onPressAuthor}
          style={({ pressed }) => [
            styles.authorRow,
            pressed && onPressAuthor && globalStyles.btnPressed,
          ]}
        >
          <Image
            source={
              comment.authorAvatar
                ? { uri: comment.authorAvatar }
                : noProfilePicture
            }
            style={styles.avatar}
            contentFit="cover"
          />

          <View style={styles.authorInfo}>
            <Text style={styles.authorName} numberOfLines={1}>
              {comment.authorName}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              @{comment.authorUsername} · {comment.createdAt}
            </Text>
          </View>
        </Pressable>

        {isOwnComment && onDelete ? (
          <Pressable
            onPress={() => onDelete(comment.id)}
            hitSlop={8}
            style={({ pressed }) => [pressed && globalStyles.btnPressed]}
          >
            <Ionicons
              name="trash-outline"
              size={16}
              color={Colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.content}>{comment.content}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  authorRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  authorInfo: {
    flex: 1,
  },
  authorName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  meta: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  content: {
    fontSize: FontSize.md,
    lineHeight: 22,
    color: Colors.text,
  },
});
