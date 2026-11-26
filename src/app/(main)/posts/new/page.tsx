import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server-client";
import CreatePostForm from "@/components/create-post-form";

export default async function NewPostPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name")
    .order("name", { ascending: true });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-zinc-50">Create post</h1>
      {error && (
        <p className="text-sm text-red-400">
          Could not load categories: {error.message}
        </p>
      )}
      <CreatePostForm categories={categories ?? []} />
    </div>
  );
}