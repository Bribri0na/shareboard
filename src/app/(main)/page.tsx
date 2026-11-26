import Link from "next/link";
import { createClient } from "@/lib/supabase/server-client";

type PostCard = {
  id: number;
  title: string;
  slug: string;
  created_at: string;
  users: { username: string | null } | null;
  categories: { name: string; slug: string } | null;
  post_images: { image_path: string; created_at: string }[];
};

type PostWithCover = Omit<PostCard, "post_images"> & {
  coverUrl: string | null;
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const supabase = await createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("name, slug")
    .order("name", { ascending: true });

  let query = supabase
    .from("posts")
    .select(
      "id, title, slug, created_at, users(username), categories(name, slug), post_images(image_path, created_at)"
    )
    .order("created_at", { ascending: false });

  if (q && q.trim()) {
    // Escape % and _ so they are searched as normal characters
    const escaped = q.trim().replace(/[%_]/g, "\\$&");
    query = query.ilike("title", "%" + escaped + "%");
  }

  const { data, error } = await query;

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
      categories: post.categories,
      coverUrl,
    };
  });

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 p-8">
        <h1 className="text-3xl font-bold text-zinc-50">Latest posts</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Discover images and ideas shared on ShareBoard.
        </p>

        <nav className="mt-6 flex flex-wrap gap-2" aria-label="Categories">
          <Link
            href="/"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-zinc-900"
          >
            All
          </Link>
          {(categories ?? []).map((category) => (
            <Link
              key={category.slug}
              href={"/category/" + category.slug}
              className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/20"
            >
              {category.name}
            </Link>
          ))}
        </nav>
      </section>

      <form action="/" className="flex gap-2">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search by title"
          className="flex-1 rounded-full border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-200"
        >
          Search
        </button>
        {q && (
          <Link
            href="/"
            className="flex items-center rounded-full border border-zinc-700 px-5 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800"
          >
            Clear
          </Link>
        )}
      </form>

      {posts.length === 0 && <p className="text-zinc-400">No posts found.</p>}

      <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {posts.map((post) => (
          <li key={post.id} className="mb-5 break-inside-avoid">
            <article className="group overflow-hidden rounded-2xl bg-zinc-900 shadow-sm ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
              <Link href={"/" + post.slug} className="block">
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
              </Link>

              {post.categories && (
                <div className="px-4 pb-4">
                  <Link
                    href={"/category/" + post.categories.slug}
                    className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-zinc-300 hover:bg-white/20"
                  >
                    {post.categories.name}
                  </Link>
                </div>
              )}
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}