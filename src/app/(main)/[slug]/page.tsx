import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server-client";
import DeletePostButton from "@/components/delete-post-button";
import DeleteCommentButton from "@/components/delete-comment-button";
import CommentForm from "@/components/comment-form";
import ReplyForm from "@/components/reply-form";

type PostDetail = {
  id: number;
  title: string;
  content: string;
  slug: string;
  created_at: string;
  user_id: string;
  users: { username: string | null } | null;
  categories: { name: string; slug: string } | null;
};

type CommentItem = {
  id: number;
  content: string;
  created_at: string;
  user_id: string;
  parent_id: number | null;
  users: { username: string | null } | null;
};

type CommentNodeProps = {
  comment: CommentItem;
  postId: number;
  repliesByParent: Map<number, CommentItem[]>;
  isAuthor: boolean;
  currentUserId: string | undefined;
  slug: string;
  depth: number;
};

// Renders one comment, its reply button, and, recursively, all of its replies
function CommentNode({
  comment,
  postId,
  repliesByParent,
  isAuthor,
  currentUserId,
  slug,
  depth,
}: CommentNodeProps) {
  // Comment author or post author can delete a comment
  const canDelete = isAuthor || currentUserId === comment.user_id;
  const replies = repliesByParent.get(comment.id) ?? [];

  return (
    <li className={depth > 0 ? "ml-6 border-l border-white/10 pl-4" : ""}>
      <div className="rounded-xl bg-zinc-800/60 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-sm text-zinc-400">
              {comment.users?.username ?? "unknown"} ·{" "}
              {new Date(comment.created_at).toLocaleDateString("en-GB")}
            </p>
            <p className="whitespace-pre-wrap text-zinc-200">
              {comment.content}
            </p>
          </div>

          {canDelete && (
            <DeleteCommentButton commentId={comment.id} slug={slug} />
          )}
        </div>

        {currentUserId && (
          <div className="mt-2">
            <ReplyForm postId={postId} slug={slug} parentId={comment.id} />
          </div>
        )}
      </div>

      {replies.length > 0 && (
        <ul className="mt-3 flex flex-col gap-3">
          {replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              postId={postId}
              repliesByParent={repliesByParent}
              isAuthor={isAuthor}
              currentUserId={currentUserId}
              slug={slug}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("posts")
    .select(
      "id, title, content, slug, created_at, user_id, users(username), categories(name, slug)"
    )
    .eq("slug", slug)
    .single();

  if (error || !data) {
    notFound();
  }

  const post = data as unknown as PostDetail;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthor = user?.id === post.user_id;

  // Load every image attached to this post, in upload order
  const { data: imageRows } = await supabase
    .from("post_images")
    .select("image_path")
    .eq("post_id", post.id)
    .order("created_at", { ascending: true });

  const imageUrls = (imageRows ?? []).map(
    (row) =>
      supabase.storage.from("post-images").getPublicUrl(row.image_path).data
        .publicUrl
  );

  const { data: commentData } = await supabase
    .from("comments")
    .select("id, content, created_at, user_id, parent_id, users(username)")
    .eq("post_id", post.id)
    .order("created_at", { ascending: true });

  const comments = (commentData ?? []) as unknown as CommentItem[];

  // Group replies under their parent comment id; top-level comments have parent_id null
  const repliesByParent = new Map<number, CommentItem[]>();
  for (const comment of comments) {
    if (comment.parent_id === null) continue;
    const list = repliesByParent.get(comment.parent_id) ?? [];
    list.push(comment);
    repliesByParent.set(comment.parent_id, list);
  }

  const topLevelComments = comments.filter((c) => c.parent_id === null);

  return (
    <div className="flex flex-col gap-8">
      <article className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-zinc-900 p-6 shadow-xl">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-zinc-50">{post.title}</h1>
          <p className="text-sm text-zinc-400">
            by {post.users?.username ?? "unknown"} ·{" "}
            {new Date(post.created_at).toLocaleDateString("en-GB")}
          </p>

          {post.categories && (
            <Link
              href={"/category/" + post.categories.slug}
              className="w-fit rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-zinc-300 hover:bg-white/20"
            >
              {post.categories.name}
            </Link>
          )}
        </header>

        {imageUrls.length > 0 && (
          <div className="flex flex-col gap-4">
            {imageUrls.map((url, index) => (
              <img
                key={url}
                src={url}
                alt={post.title + " image " + (index + 1)}
                className="w-full rounded-xl object-cover"
              />
            ))}
          </div>
        )}

        <p className="whitespace-pre-wrap text-zinc-200">{post.content}</p>

        {isAuthor && (
          <div className="flex justify-end gap-3">
            <Link
              href={"/" + post.slug + "/edit"}
              className="rounded-full border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
            >
              Edit
            </Link>
            <DeletePostButton postId={post.id} />
          </div>
        )}
      </article>

      <section className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-zinc-900 p-6 shadow-xl">
        <h2 className="text-xl font-semibold text-zinc-50">
          Comments ({comments.length})
        </h2>

        {topLevelComments.length === 0 && (
          <p className="text-zinc-400">No comments yet.</p>
        )}

        <ul className="flex flex-col gap-3">
          {topLevelComments.map((comment) => (
            <CommentNode
              key={comment.id}
              comment={comment}
              postId={post.id}
              repliesByParent={repliesByParent}
              isAuthor={isAuthor}
              currentUserId={user?.id}
              slug={post.slug}
              depth={0}
            />
          ))}
        </ul>

        {user ? (
          <CommentForm postId={post.id} slug={post.slug} />
        ) : (
          <p className="text-zinc-400">
            <Link href="/auth/login" className="font-medium text-zinc-100 underline">
              Log in
            </Link>{" "}
            to write a comment.
          </p>
        )}
      </section>
    </div>
  );
}