import { FeedPost, PostCard } from "@/components/feed/PostCard";
import {
  Colors,
  FontSize,
  FontWeight,
  globalStyles,
  Radius,
  Spacing,
} from "@/constant/theme";
import { useFeedPosts } from "@/hooks/feed/useFeedPosts";
import { useUserProfile } from "@/hooks/profile/useUserProfile";
import { useAuth } from "@/provider/AuthProvider";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { Href, router, useFocusEffect } from "expo-router";
import { ReactNode, useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

const noProfilePicture = require("@/assets/images/no-profile-picture.jpeg");

interface ProfileViewProps {
  userId?: string;
  headerActions?: ReactNode;
}

export function ProfileView({ userId, headerActions }: ProfileViewProps) {
  const { session } = useAuth();
  const currentUserId = session?.user.id;
  const { profile, loading, error, refetch } = useUserProfile(userId);
  const {
    posts,
    loading: postsLoading,
    error: postsError,
    refetch: refetchPosts,
    removePost,
    toggleLike,
    toggleFollow,
  } = useFeedPosts(currentUserId, {
    authorUid: userId,
    enabled: Boolean(userId),
  });
  const [refreshing, setRefreshing] = useState(false);
  const isFirstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      refetch();
      refetchPosts();
    }, [refetch, refetchPosts]),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchPosts()]);
    setRefreshing(false);
  }, [refetch, refetchPosts]);

  const handleOpenComments = (postId: string) => {
    router.push(`/feed/comments/${postId}` as Href);
  };

  const handleDeletePost = (post: FeedPost) => {
    Alert.alert("Delete post", "Are you sure you want to delete this post?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => removePost(post),
      },
    ]);
  };

  if (loading && !profile) {
    return (
      <View style={[globalStyles.screen, globalStyles.center]}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={[globalStyles.screen, globalStyles.center]}>
        <Text style={globalStyles.bodyError}>
          {error ?? "No se pudo cargar el perfil"}
        </Text>
      </View>
    );
  }

  return (
    <View style={globalStyles.screenPadded}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            {headerActions}

            <View style={styles.header}>
              <Image
                source={
                  profile.avatar_url
                    ? { uri: profile.avatar_url }
                    : noProfilePicture
                }
                style={styles.avatar}
                contentFit="cover"
              />

              <View style={styles.info}>
                <View>
                  <Text style={styles.fullName} numberOfLines={1}>
                    {profile.full_name}
                  </Text>
                  <Text style={styles.username} numberOfLines={1}>
                    @{profile.username}
                  </Text>
                </View>

                <View style={styles.statsRow}>
                  <View>
                    <Text style={styles.statValue}>
                      {profile.followers_count}
                    </Text>
                    <Text style={styles.statLabel}>Followers</Text>
                  </View>

                  <View>
                    <Text style={styles.statValue}>
                      {profile.following_count}
                    </Text>
                    <Text style={styles.statLabel}>Following</Text>
                  </View>
                </View>
              </View>
            </View>

            {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

            <View style={[globalStyles.divider, styles.divider]} />
          </View>
        }
        ListEmptyComponent={
          postsLoading ? (
            <View style={[globalStyles.center, styles.emptyState]}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : postsError ? (
            <View style={[globalStyles.card, styles.emptyCard]}>
              <Text style={globalStyles.bodyError}>{postsError}</Text>
            </View>
          ) : (
            <View style={[globalStyles.card, styles.emptyCard]}>
              <Ionicons
                name="newspaper-outline"
                size={28}
                color={Colors.textSecondary}
              />
              <Text style={styles.emptyTitle}>No posts yet</Text>
              <Text style={[globalStyles.bodyMuted, styles.emptyText]}>
                Posts shared by this user will appear here.
              </Text>
            </View>
          )
        }
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            isOwnPost={item.authorId === currentUserId}
            onLike={() => toggleLike(item)}
            onComment={handleOpenComments}
            onFollow={() => toggleFollow(item)}
            onDelete={() => handleDeletePost(item)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: {
    flexGrow: 1,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  info: {
    flex: 1,
    gap: Spacing.sm,
  },
  fullName: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  username: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxl,
  },
  statValue: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  bio: {
    fontSize: FontSize.md,
    lineHeight: 22,
    color: Colors.text,
    marginTop: Spacing.md,
  },
  divider: {
    marginTop: Spacing.lg,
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
});
