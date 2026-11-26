"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server-client";
import { postSchema, type PostInput } from "@/lib/schemas";

const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|heic)$/i;

function isImageFile(file: File) {
  return file.type.startsWith("image/") || IMAGE_EXT.test(file.name);
}

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "post"
  );
}

export async function createPost(input: PostInput & { images?: File[] }) {
  const parsed = postSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const categoryId = Number(parsed.data.categoryId);

  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { error: "Please choose a category." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to create a post." };
  }

  const files = input.images ?? [];

  if (files.length > MAX_IMAGES) {
    return { error: "You can upload up to 5 images." };
  }

  for (const file of files) {
    if (!isImageFile(file)) {
      return { error: "Only image files are allowed." };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { error: "Each image must be 5 MB or smaller." };
    }
  }

  const slug =
    slugify(parsed.data.title) + "-" + Date.now().toString(36);

  const { data: post, error: postError } = await supabase
    .from("posts")
    .insert({
      title: parsed.data.title,
      content: parsed.data.content,
      slug: slug,
      user_id: user.id,
      category_id: categoryId,
    })
    .select("id")
    .single();

  if (postError) {
    return { error: "Could not create post: " + postError.message };
  }

  for (const file of files) {
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const imagePath =
      user.id +
      "/" +
      Date.now() +
      "-" +
      Math.random().toString(36).slice(2) +
      "." +
      extension;

    const { error: uploadError } = await supabase.storage
      .from("post-images")
      .upload(imagePath, file);

    if (uploadError) {
      return { error: "Could not upload image: " + uploadError.message };
    }

    const { error: linkError } = await supabase
      .from("post_images")
      .insert({ post_id: post.id, image_path: imagePath });

    if (linkError) {
      return { error: "Could not save image: " + linkError.message };
    }
  }

  revalidatePath("/");

  return { success: true, id: post.id };
}