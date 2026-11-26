"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { postSchema, type PostInput } from "@/lib/schemas";
import { updatePost } from "@/actions/update-post";

const MAX_IMAGES = 5;
// Next.js limits each Server Action request to about 1 MB; keep a margin below it
const MAX_NEW_BYTES = 900 * 1024;

type ExistingImage = {
  id: number;
  url: string;
};

type EditPostFormProps = {
  post: {
    id: number;
    slug: string;
    title: string;
    content: string;
    categoryId: number;
  };
  categories: { id: number; name: string }[];
  images: ExistingImage[];
};

function formatMB(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

const inputClass =
  "rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none";

export default function EditPostForm({
  post,
  categories,
  images,
}: EditPostFormProps) {
  const router = useRouter();
  const [removeIds, setRemoveIds] = useState<number[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PostInput>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: post.title,
      content: post.content,
      categoryId: String(post.categoryId),
    },
  });

  const keptCount = images.filter((img) => !removeIds.includes(img.id)).length;
  const newBytes = newImages.reduce((sum, file) => sum + file.size, 0);
  const isTooLarge = newBytes > MAX_NEW_BYTES;
  const isOverLimit = keptCount + newImages.length > MAX_IMAGES;

  function toggleRemove(id: number) {
    setRemoveIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleNewImages(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);

    if (keptCount + selected.length > MAX_IMAGES) {
      toast.error(
        `A post can have up to ${MAX_IMAGES} images. You are keeping ${keptCount}, so you can add ${MAX_IMAGES - keptCount} more.`
      );
      event.target.value = "";
      setNewImages([]);
      return;
    }

    const selectedBytes = selected.reduce((sum, file) => sum + file.size, 0);

    if (selectedBytes > MAX_NEW_BYTES) {
      toast.error(
        `New images are too large (${formatMB(selectedBytes)} in total). Please choose fewer or smaller images.`,
        { duration: 8000 }
      );
    }

    setNewImages(selected);
  }

  async function onSubmit(values: PostInput) {
    if (isTooLarge || isOverLimit) {
      toast.error("Please fix the images before saving.");
      return;
    }

    const result = await updatePost(post.id, {
      ...values,
      newImages,
      removeImageIds: removeIds,
    });

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success("Post updated!");
    router.push("/" + post.slug);
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-zinc-900 p-6 shadow-xl"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium text-zinc-300">
          Title
        </label>
        <input id="title" type="text" {...register("title")} className={inputClass} />
        {errors.title && (
          <p className="text-sm text-red-400">{errors.title.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="categoryId" className="text-sm font-medium text-zinc-300">
          Category
        </label>
        <select id="categoryId" {...register("categoryId")} className={inputClass}>
          <option value="">Choose a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {errors.categoryId && (
          <p className="text-sm text-red-400">{errors.categoryId.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="content" className="text-sm font-medium text-zinc-300">
          Content
        </label>
        <textarea id="content" rows={6} {...register("content")} className={inputClass} />
        {errors.content && (
          <p className="text-sm text-red-400">{errors.content.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium text-zinc-300">
          Current images ({keptCount} of {MAX_IMAGES} kept)
        </p>

        {images.length === 0 && (
          <p className="text-sm text-zinc-500">This post has no images.</p>
        )}

        {images.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((image) => {
              const removed = removeIds.includes(image.id);
              return (
                <li key={image.id} className="flex flex-col gap-2">
                  <img
                    src={image.url}
                    alt="Post image"
                    className={
                      "h-28 w-full rounded-lg object-cover " +
                      (removed ? "opacity-30" : "")
                    }
                  />
                  <button
                    type="button"
                    onClick={() => toggleRemove(image.id)}
                    className={
                      "rounded-full px-3 py-1 text-xs font-medium " +
                      (removed
                        ? "bg-white text-zinc-900 hover:bg-zinc-200"
                        : "bg-red-500/15 text-red-400 hover:bg-red-500/25")
                    }
                  >
                    {removed ? "Undo" : "Remove"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="images" className="text-sm font-medium text-zinc-300">
          Add images (optional, up to {MAX_IMAGES} in total)
        </label>
        <input
          id="images"
          type="file"
          accept="image/*"
          multiple
          onChange={handleNewImages}
          className="text-sm text-zinc-300 file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-1.5 file:text-sm file:font-medium file:text-zinc-900 hover:file:bg-zinc-200"
        />

        {newImages.length > 0 && !isTooLarge && (
          <p className="text-xs text-zinc-400">
            {newImages.length} new image{newImages.length > 1 ? "s" : ""} selected ·{" "}
            {formatMB(newBytes)} total
          </p>
        )}

        {isTooLarge && (
          <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
            New images are too large: {formatMB(newBytes)} in total. The limit is
            about 0.9 MB, so saving will fail. Please choose fewer or smaller
            images.
          </p>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting || isTooLarge || isOverLimit}
          className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}