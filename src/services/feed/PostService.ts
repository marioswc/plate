import { FeedPost } from "@/components/feed/PostCard";
import { supabase } from "@/lib/supabase";
import { File } from "expo-file-system";
import { Platform } from "react-native";

const PHOTO_BUCKET = "photos";
const MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
export const POST_MESSAGE_MAX_LENGTH = 500;

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/heic": "heic",
  "image/heif": "heif",
};

export interface PostPhotoInput {
  uri: string;
  mimeType?: string | null;
  fileSize?: number | null;
}

export interface CreatePostInput {
  message?: string;
  photo?: PostPhotoInput | null;
  routineId?: string | null;
}

export type FeedResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function validatePostPhoto(photo: PostPhotoInput): string | null {
  const mime = photo.mimeType?.toLowerCase().trim();
  if (!mime || !ALLOWED_TYPES[mime]) {
    return "Unsupported image format. Use JPG, PNG, HEIC, or HEIF.";
  }

  if (photo.fileSize && photo.fileSize > MAX_SIZE_BYTES) {
    return "Image must be 4 MB or smaller.";
  }

  return null;
}

async function uploadPostPhoto(
  userUid: string,
  photo: PostPhotoInput,
): Promise<FeedResult<string>> {
  const validationError = validatePostPhoto(photo);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const mime = photo.mimeType!.toLowerCase().trim();
  const contentType = mime === "image/jpg" ? "image/jpeg" : mime;
  const filePath = `photos_post/${userUid}/${Date.now()}.${ALLOWED_TYPES[mime]}`;

  try {
    const arrayBuffer =
      Platform.OS === "web"
        ? await (await fetch(photo.uri)).arrayBuffer()
        : await new File(photo.uri).arrayBuffer();

    if (arrayBuffer.byteLength > MAX_SIZE_BYTES) {
      return { ok: false, error: "Image must be 4 MB or smaller." };
    }

    const { error } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(filePath, arrayBuffer, { contentType });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("size")) {
        return { ok: false, error: "Image must be 4 MB or smaller." };
      }
      if (msg.includes("mime")) {
        return {
          ok: false,
          error: "Unsupported image format. Use JPG, PNG, HEIC, or HEIF.",
        };
      }
      return {
        ok: false,
        error: error.message || "Could not upload photo. Please try again.",
      };
    }

    const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(filePath);
    return { ok: true, data: data.publicUrl };
  } catch {
    return { ok: false, error: "Could not upload photo. Please try again." };
  }
}

export async function createPost(
  userUid: string,
  input: CreatePostInput,
): Promise<FeedResult<{ post_id: string }>> {
  const message = input.message?.trim() ?? "";
  const routineId = input.routineId ?? null;

  if (!message && !input.photo && !routineId) {
    return {
      ok: false,
      error: "Add a message, photo, or routine to publish.",
    };
  }

  if (message.length > POST_MESSAGE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Message must be ${POST_MESSAGE_MAX_LENGTH} characters or less.`,
    };
  }

  let photoUrl: string | null = null;
  if (input.photo) {
    const uploadRes = await uploadPostPhoto(userUid, input.photo);
    if (!uploadRes.ok) {
      return uploadRes;
    }
    photoUrl = uploadRes.data;
  }

  const { data, error } = await supabase
    .from("posts")
    .insert({
      user_uid: userUid,
      message: message || null,
      photo_url: photoUrl,
      routine_id: routineId,
    })
    .select("post_id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Could not create post. Please try again.",
    };
  }

  return { ok: true, data };
}

export async function deletePost(
  userUid: string,
  postId: string,
  photoUrl?: string | null,
): Promise<FeedResult<null>> {
  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("post_id", postId)
    .eq("user_uid", userUid);

  if (error) {
    return { ok: false, error: error.message };
  }

  if (photoUrl) {
    const marker = `/object/public/${PHOTO_BUCKET}/`;
    const index = photoUrl.indexOf(marker);
    if (index !== -1) {
      const storagePath = photoUrl.slice(index + marker.length).split("?")[0];
      await supabase.storage.from(PHOTO_BUCKET).remove([storagePath]);
    }
  }

  return { ok: true, data: null };
}

export async function toggleLikePost(
  userUid: string,
  postId: string,
  currentlyLiked: boolean,
): Promise<FeedResult<boolean>> {
  if (currentlyLiked) {
    const { error } = await supabase
      .from("likes_post")
      .delete()
      .eq("post_id", postId)
      .eq("user_uid", userUid);

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, data: false };
  }

  const { error } = await supabase
    .from("likes_post")
    .insert({ post_id: postId, user_uid: userUid });

  if (error && error.code !== "23505") {
    return { ok: false, error: error.message };
  }

  return { ok: true, data: true };
}

export async function toggleFollowUser(
  followerId: string,
  followingId: string,
  currentlyFollowing: boolean,
): Promise<FeedResult<boolean>> {
  if (followerId === followingId) {
    return { ok: false, error: "You cannot follow yourself." };
  }

  if (currentlyFollowing) {
    const { error } = await supabase
      .from("following_list")
      .delete()
      .eq("follower_id", followerId)
      .eq("following_id", followingId);

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, data: false };
  }

  const { error } = await supabase
    .from("following_list")
    .insert({ follower_id: followerId, following_id: followingId });

  if (error && error.code !== "23505") {
    return { ok: false, error: error.message };
  }

  return { ok: true, data: true };
}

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

export async function getFeedPosts(
  currentUserUid?: string,
  authorUid?: string,
): Promise<FeedResult<FeedPost[]>> {
  let postsQuery = supabase
    .from("posts")
    .select(
      "post_id, user_uid, message, photo_url, routine_id, created_at, author:users!user_uid(username, full_name, avatar_url), routines(name), likes_post(user_uid), post_comments(comment_id)",
    )
    .order("created_at", { ascending: false })
    .limit(30);

  if (authorUid) {
    postsQuery = postsQuery.eq("user_uid", authorUid);
  }

  const [postsRes, followingRes] = await Promise.all([
    postsQuery,
    currentUserUid && authorUid !== currentUserUid
      ? supabase
          .from("following_list")
          .select("following_id")
          .eq("follower_id", currentUserUid)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (postsRes.error) {
    return { ok: false, error: postsRes.error.message };
  }

  const followingIds = new Set(
    (followingRes.data ?? []).map((row) => row.following_id),
  );

  const posts: FeedPost[] = (postsRes.data ?? []).map((row) => {
    const author = Array.isArray(row.author) ? row.author[0] : row.author;
    const routine = Array.isArray(row.routines)
      ? row.routines[0]
      : row.routines;
    const likes = Array.isArray(row.likes_post) ? row.likes_post : [];
    const comments = Array.isArray(row.post_comments) ? row.post_comments : [];

    return {
      id: row.post_id,
      authorId: row.user_uid,
      authorName: author?.full_name ?? "User",
      authorUsername: author?.username ?? "user",
      authorAvatar: author?.avatar_url ?? null,
      createdAt: formatRelativeTime(row.created_at),
      content: row.message ?? "",
      imageUrl: row.photo_url ?? null,
      routineId: row.routine_id ?? null,
      routineName: routine?.name ?? null,
      likesCount: likes.length,
      commentsCount: comments.length,
      liked: currentUserUid
        ? likes.some((like) => like.user_uid === currentUserUid)
        : false,
      following: followingIds.has(row.user_uid),
    };
  });

  return { ok: true, data: posts };
}
