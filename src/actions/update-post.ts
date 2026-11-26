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

type UpdatePostInput = PostInput & {
  newImages?: File[];
  removeImageIds?: number[];
};

export async function updatePost(postId: number, input: UpdatePostInput) {
  const parsed = postSchema.safeParse({
    title: input.title,
    content: input.content,
    categoryId: input.categoryId,
  });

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
    return { error: "You must be logged in to edit a post." };
  }

  const newFiles = input.newImages ?? [];
  const removeIds = input.removeImageIds ?? [];

  for (const file of newFiles) {
    if (!isImageFile(file)) {
      return { error: "Only image files are allowed." };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { error: "Each image must be 5 MB or smaller." };
    }
  }

  // Check how many images the post will have after the change
  const { data: currentImages, error: currentError } = await supabase
    .from("post_images")
    .select("id, image_path")
    .eq("post_id", postId);

  if (currentError) {
    return { error: "Could not load images: " + currentError.message };
  }

  const toRemove = (currentImages ?? []).filter((img) =>
    removeIds.includes(img.id)
  );
  const remainingCount = (currentImages ?? []).length - toRemove.length;

  if (remainingCount + newFiles.length > MAX_IMAGES) {
    return { error: "A post can have up to 5 images." };
  }

  // Update the post first; this also checks that the user is the author
  const { data: updated, error: updateError } = await supabase
    .from("posts")
    .update({
      title: parsed.data.title,
      content: parsed.data.content,
      category_id: categoryId,
    })
    .eq("id", postId)
    .eq("user_id", user.id)
    .select("id");

  if (updateError) {
    return { error: "Could not update post: " + updateError.message };
  }

  if (!updated || updated.length === 0) {
    return { error: "You are not allowed to edit this post." };
  }

  // Remove the images the author deleted: database row first, then the file
  if (toRemove.length > 0) {
    const { data: deletedRows, error: deleteError } = await supabase
      .from("post_images")
      .delete()
      .in("id", toRemove.map((img) => img.id))
      .select("id");

    if (deleteError) {
      return { error: "Could not remove images: " + deleteError.message };
    }

    const deletedIds = (deletedRows ?? []).map((row) => row.id);
    const paths = toRemove
      .filter((img) => deletedIds.includes(img.id))
      .map((img) => img.image_path);

    if (paths.length > 0) {
      await supabase.storage.from("post-images").remove(paths);
    }
  }

  // Upload the new images and link them to the post
  for (const file of newFiles) {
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
      .insert({ post_id: postId, image_path: imagePath });

    if (linkError) {
      return { error: "Could not save image: " + linkError.message };
    }
  }

  revalidatePath("/", "layout");

  return { success: true };
}