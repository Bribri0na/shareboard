import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server-client";
import DeletePostButton from "@/components/delete-post-button";

type ProfilePost = {
  id: number;
  title: string;
  slug: string;
  created_at: string;
  categories: { name: string; slug: string } | null;
  post_images: { image_path: string; created_at: string }[];
};

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  const { data, error } = await supabase
    .from("posts")
    .select(
      "id, title, slug, created_at, categories(name, slug), post_images(image_path, created_at)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <p className="text-red-400">
        Could not load your posts: {error.message}
      </p>
    );
  }

  const rawPosts = (data ?? []) as unknown as ProfilePost[];

  const posts = rawPosts.map((post) => {
    const firstImage = [...post.post_images].sort((a, b) =>
      a.created_at.localeCompare(b.created_at)
    )[0];

    const coverUrl = firstImage
      ? supabase.storage.from("post-images").getPublicUrl(firstImage.image_path)
          .data.publicUrl
      : null;

    return { ...post, coverUrl };
  });

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 p-8">
        <h1 className="text-3xl font-bold text-zinc-50">
          {profile?.username ?? user.email}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          {posts.length} {posts.length === 1 ? "post" : "posts"}
        </p>
        <Link
          href="/posts/new"
          className="mt-6 inline-block rounded-full bg-white px-5 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-200"
        >
          Create post
        </Link>
      </section>

      {posts.length === 0 && (
        <p className="text-zinc-400">You have not posted anything yet.</p>
      )}

      <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {posts.map((post) => (
          <li key={post.id} className="mb-5 break-inside-avoid">
            <article className="overflow-hidden rounded-2xl bg-zinc-900 shadow-sm ring-1 ring-white/10">
              <Link href={"/" + post.slug} className="block">
                {post.coverUrl ? (
                  <img
                    src={post.coverUrl}
                    alt={post.title}
                    loading="lazy"
                    className="w-full object-cover"
                  />
                ) : (
                  <div className="h-48 bg-gradient-to-br from-zinc-800 to-zinc-900" />
                )}

                <div className="flex flex-col gap-1 p-4">
                  <h2 className="line-clamp-2 text-base font-semibold text-zinc-50">
                    {post.title}
                  </h2>
                  {post.categories && (
                    <p className="text-sm text-zinc-400">
                      {post.categories.name}
                    </p>
                  )}
                </div>
              </Link>

              <div className="flex gap-2 px-4 pb-4">
                <Link
                  href={"/" + post.slug + "/edit"}
                  className="rounded-full border border-zinc-700 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  Edit
                </Link>
                <DeletePostButton postId={post.id} />
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}