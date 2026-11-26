import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server-client";
import EditPostForm from "@/components/edit-post-form";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data, error } = await supabase
    .from("posts")
    .select("id, title, content, slug, user_id, category_id")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    notFound();
  }

  // Only the author may open the edit page
  if (data.user_id !== user.id) {
    notFound();
  }

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name")
    .order("name", { ascending: true });

  const { data: imageRows } = await supabase
    .from("post_images")
    .select("id, image_path, created_at")
    .eq("post_id", data.id)
    .order("created_at", { ascending: true });

  const images = (imageRows ?? []).map((row) => ({
    id: row.id as number,
    url: supabase.storage.from("post-images").getPublicUrl(row.image_path).data
      .publicUrl,
  }));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-zinc-50">Edit post</h1>
      <EditPostForm
        post={{
          id: data.id,
          slug: data.slug,
          title: data.title,
          content: data.content,
          categoryId: data.category_id,
        }}
        categories={categories ?? []}
        images={images}
      />
    </div>
  );
}