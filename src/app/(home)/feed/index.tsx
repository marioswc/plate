import { CreatePostBar } from "@/components/feed/CreatePostBar";
import { FeedPost, PostCard } from "@/components/feed/PostCard";
import {
  Colors,
  FontSize,
  FontWeight,
  globalStyles,
  Spacing,
} from "@/constant/theme";
import { useFeedPosts } from "@/hooks/feed/useFeedPosts";
import { useAuth } from "@/provider/AuthProvider";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Href, router, useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function FeedScreen() {
  const { session } = useAuth();
  const {
    posts,
    loading,
    error,
    refetch,
    removePost,
    toggleLike,
    toggleFollow,
  } = useFeedPosts(session?.user.id);
  const isFirstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      refetch();
    }, [refetch]),
  );

  const openCreate = (mode?: "photo" | "routine") => {
    router.push(
      mode
        ? ({ pathname: "/feed/create", params: { mode } } as Href)
        : ("/feed/create" as Href),
    );
  };

  const handleOpenProfile = (authorId: string) => {
    if (authorId === session?.user.id) {
      router.push("/profile" as Href);
      return;
    }
    router.push({
      pathname: "/feed/user/[id]",
      params: { id: authorId },
    } as Href);
  };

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

  return (
    <View style={[globalStyles.screenPadded, styles.container]}>
      <Text style={globalStyles.h2}>Feed</Text>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && posts.length > 0}
            onRefresh={refetch}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <CreatePostBar
            onCreatePost={() => openCreate()}
            onAddPhoto={() => openCreate("photo")}
            onShareRoutine={() => openCreate("routine")}
          />
        }
        ListHeaderComponentStyle={styles.header}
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
                name="newspaper-outline"
                size={28}
                color={Colors.textSecondary}
              />
              <Text style={styles.emptyTitle}>No posts today</Text>
              <Text style={[globalStyles.bodyMuted, styles.emptyText]}>
                Be the first to share your workout or pull down to refresh.
              </Text>
            </View>
          )
        }
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            isOwnPost={item.authorId === session?.user.id}
            onPressAuthor={handleOpenProfile}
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
  container: {
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  header: {
    marginBottom: Spacing.md,
  },
  listContent: {
    flexGrow: 1,
    gap: Spacing.md,
    paddingBottom: Spacing.xxl,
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
