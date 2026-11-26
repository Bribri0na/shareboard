import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server-client";

type PostCard = {
  id: number;
  title: string;
  slug: string;
  created_at: string;
  users: { username: string | null } | null;
  post_images: { image_path: string; created_at: string }[];
};

type PostWithCover = Omit<PostCard, "post_images"> & {
  coverUrl: string | null;
};

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, slug")
    .order("name", { ascending: true });

  const category = (categories ?? []).find((item) => item.slug === slug);

  if (!category) {
    notFound();
  }

  const { data, error } = await supabase
    .from("posts")
    .select(
      "id, title, slug, created_at, users(username), post_images(image_path, created_at)"
    )
    .eq("category_id", category.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <p className="text-red-400">Could not load posts: {error.message}</p>
    );
  }

  const rawPosts = (data ?? []) as unknown as PostCard[];

  // Use the first uploaded image as the cover of each post
  const posts: PostWithCover[] = rawPosts.map((post) => {
    const firstImage = [...post.post_images].sort((a, b) =>
      a.created_at.localeCompare(b.created_at)
    )[0];

    const coverUrl = firstImage
      ? supabase.storage.from("post-images").getPublicUrl(firstImage.image_path)
          .data.publicUrl
      : null;

    return {
      id: post.id,
      title: post.title,
      slug: post.slug,
      created_at: post.created_at,
      users: post.users,
      coverUrl,
    };
  });

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 p-8">
        <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-200">
          ← Back to all posts
        </Link>
        <h1 className="mt-2 text-3xl font-bold text-zinc-50">{category.name}</h1>
        <p className="mt-1 text-sm text-zinc-400">
          {posts.length} {posts.length === 1 ? "post" : "posts"}
        </p>

        <nav className="mt-6 flex flex-wrap gap-2" aria-label="Categories">
          <Link
            href="/"
            className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/20"
          >
            All
          </Link>
          {(categories ?? []).map((item) =>
            item.slug === category.slug ? (
              <span
                key={item.slug}
                className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-zinc-900"
              >
                {item.name}
              </span>
            ) : (
              <Link
                key={item.slug}
                href={"/category/" + item.slug}
                className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/20"
              >
                {item.name}
              </Link>
            )
          )}
        </nav>
      </section>

      {posts.length === 0 && (
        <p className="text-zinc-400">No posts in this category yet.</p>
      )}

      <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {posts.map((post) => (
          <li key={post.id} className="mb-5 break-inside-avoid">
            <Link href={"/" + post.slug} className="group block">
              <article className="overflow-hidden rounded-2xl bg-zinc-900 shadow-sm ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                {post.coverUrl ? (
                  <img
                    src={post.coverUrl}
                    alt={post.title}
                    loading="lazy"
                    className="w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="h-48 bg-gradient-to-br from-zinc-800 to-zinc-900" />
                )}

                <div className="flex flex-col gap-1 p-4">
                  <h2 className="line-clamp-2 text-base font-semibold text-zinc-50">
                    {post.title}
                  </h2>
                  <p className="text-sm text-zinc-400">
                    by {post.users?.username ?? "unknown"}
                  </p>
                </div>
              </article>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}