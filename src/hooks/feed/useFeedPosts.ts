import { FeedPost } from "@/components/feed/PostCard";
import {
  deletePost,
  getFeedPosts,
  toggleFollowUser,
  toggleLikePost,
} from "@/services/feed/PostService";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";

export interface UseFeedPostsOptions {
  authorUid?: string;
  enabled?: boolean;
}

export function useFeedPosts(
  userUid?: string,
  options?: UseFeedPostsOptions,
) {
  const authorUid = options?.authorUid;
  const enabled = options?.enabled ?? true;
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const pendingLikes = useRef(new Set<string>());
  const pendingFollows = useRef(new Set<string>());

  const fetchPosts = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const result = await getFeedPosts(userUid, authorUid);
    if (result.ok) {
      setPosts(result.data);
    } else {
      setError(result.error);
    }

    setLoading(false);
  }, [userUid, authorUid, enabled]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const removePost = useCallback(
    async (post: FeedPost) => {
      if (!userUid) return;

      const result = await deletePost(userUid, post.id, post.imageUrl);
      if (!result.ok) {
        Alert.alert("Error", result.error);
        return;
      }
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
    },
    [userUid],
  );

  const toggleLike = useCallback(
    async (post: FeedPost) => {
      if (!userUid || pendingLikes.current.has(post.id)) return;

      const wasLiked = Boolean(post.liked);
      pendingLikes.current.add(post.id);

      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? {
                ...item,
                liked: !wasLiked,
                likesCount: Math.max(0, item.likesCount + (wasLiked ? -1 : 1)),
              }
            : item,
        ),
      );

      const result = await toggleLikePost(userUid, post.id, wasLiked);
      pendingLikes.current.delete(post.id);

      if (!result.ok) {
        setPosts((prev) =>
          prev.map((item) =>
            item.id === post.id
              ? { ...item, liked: wasLiked, likesCount: post.likesCount }
              : item,
          ),
        );
        Alert.alert("Error", result.error);
      }
    },
    [userUid],
  );

  const toggleFollow = useCallback(
    async (post: FeedPost) => {
      if (
        !userUid ||
        userUid === post.authorId ||
        pendingFollows.current.has(post.authorId)
      ) {
        return;
      }

      const wasFollowing = Boolean(post.following);
      pendingFollows.current.add(post.authorId);

      setPosts((prev) =>
        prev.map((item) =>
          item.authorId === post.authorId
            ? { ...item, following: !wasFollowing }
            : item,
        ),
      );

      const result = await toggleFollowUser(
        userUid,
        post.authorId,
        wasFollowing,
      );
      pendingFollows.current.delete(post.authorId);

      if (!result.ok) {
        setPosts((prev) =>
          prev.map((item) =>
            item.authorId === post.authorId
              ? { ...item, following: wasFollowing }
              : item,
          ),
        );
        Alert.alert("Error", result.error);
      }
    },
    [userUid],
  );

  return {
    posts,
    loading,
    error,
    refetch: fetchPosts,
    removePost,
    toggleLike,
    toggleFollow,
  };
}
