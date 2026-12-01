import {
  createComment,
  deleteComment,
  getPostComments,
  PostComment,
} from "@/services/feed/CommentService";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";

export function usePostComments(postId?: string, userUid?: string) {
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    if (!postId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const result = await getPostComments(postId);
    if (result.ok) {
      setComments(result.data);
    } else {
      setError(result.error);
    }

    setLoading(false);
  }, [postId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const addComment = useCallback(
    async (content: string): Promise<boolean> => {
      if (!postId || !userUid || submitting) return false;

      setSubmitting(true);
      const result = await createComment(postId, userUid, content);
      setSubmitting(false);

      if (!result.ok) {
        Alert.alert("Error", result.error);
        return false;
      }

      setComments((prev) => [...prev, result.data]);
      return true;
    },
    [postId, userUid, submitting],
  );

  const removeComment = useCallback(
    async (commentId: string) => {
      if (!userUid) return;

      const result = await deleteComment(commentId, userUid);
      if (!result.ok) {
        Alert.alert("Error", result.error);
        return;
      }

      setComments((prev) => prev.filter((item) => item.id !== commentId));
    },
    [userUid],
  );

  return {
    comments,
    loading,
    submitting,
    error,
    refetch: fetchComments,
    addComment,
    removeComment,
  };
}
