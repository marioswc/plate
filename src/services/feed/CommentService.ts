import { supabase } from "@/lib/supabase";

export const COMMENT_MAX_LENGTH = 300;

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string | null;
  content: string;
  createdAt: string;
}

export type CommentResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const COMMENT_SELECT =
  "comment_id, post_id, user_uid, content, created_at, author:users!user_uid(username, full_name, avatar_url)";

function formatRelativeTime(isoDate: string): string {
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000),
  );
  if (diffSec < 60) return "now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
}

function mapCommentRow(row: {
  comment_id: string;
  post_id: string;
  user_uid: string;
  content: string;
  created_at: string;
  author:
    | { username: string; full_name: string; avatar_url: string | null }
    | { username: string; full_name: string; avatar_url: string | null }[]
    | null;
}): PostComment {
  const author = Array.isArray(row.author) ? row.author[0] : row.author;

  return {
    id: row.comment_id,
    postId: row.post_id,
    authorId: row.user_uid,
    authorName: author?.full_name ?? "User",
    authorUsername: author?.username ?? "user",
    authorAvatar: author?.avatar_url ?? null,
    content: row.content,
    createdAt: formatRelativeTime(row.created_at),
  };
}

export async function getPostComments(
  postId: string,
): Promise<CommentResult<PostComment[]>> {
  const { data, error } = await supabase
    .from("post_comments")
    .select(COMMENT_SELECT)
    .eq("post_id", postId)
    .order("created_at", { ascending: true });

  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    data: (data ?? []).map(mapCommentRow),
  };
}

export async function createComment(
  postId: string,
  userUid: string,
  content: string,
): Promise<CommentResult<PostComment>> {
  const trimmed = content.trim();

  if (!trimmed) {
    return { ok: false, error: "Write a comment before sending." };
  }

  if (trimmed.length > COMMENT_MAX_LENGTH) {
    return {
      ok: false,
      error: `Comment must be ${COMMENT_MAX_LENGTH} characters or less.`,
    };
  }

  const { data, error } = await supabase
    .from("post_comments")
    .insert({
      post_id: postId,
      user_uid: userUid,
      content: trimmed,
    })
    .select(COMMENT_SELECT)
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Could not send comment. Please try again.",
    };
  }

  return { ok: true, data: mapCommentRow(data) };
}

export async function deleteComment(
  commentId: string,
  userUid: string,
): Promise<CommentResult<null>> {
  const { error } = await supabase
    .from("post_comments")
    .delete()
    .eq("comment_id", commentId)
    .eq("user_uid", userUid);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, data: null };
}
