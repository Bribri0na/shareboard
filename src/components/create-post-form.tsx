"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { postSchema, type PostInput } from "@/lib/schemas";
import { createPost } from "@/actions/create-post";

const MAX_IMAGES = 5;
// Next.js limits each Server Action request to about 1 MB; keep a margin below it
const MAX_TOTAL_BYTES = 900 * 1024;

type CategoryOption = {
  id: number;
  name: string;
};

function formatMB(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

const inputClass =
  "rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-zinc-100 placeholder:text-zinc-500 focus:border-rose-400 focus:outline-none";

export default function CreatePostForm({
  categories,
}: {
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [images, setImages] = useState<File[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PostInput>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: "",
      content: "",
      categoryId: "",
    },
  });

  const totalBytes = images.reduce((sum, file) => sum + file.size, 0);
  const isTooLarge = totalBytes > MAX_TOTAL_BYTES;

  function handleImagesChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);

    if (selected.length > MAX_IMAGES) {
      toast.error(`You can upload up to ${MAX_IMAGES} images.`);
      event.target.value = "";
      setImages([]);
      return;
    }

    const selectedTotal = selected.reduce((sum, file) => sum + file.size, 0);

    // Pop up a warning right away, so the user does not have to wait until Publish
    if (selectedTotal > MAX_TOTAL_BYTES) {
      toast.error(
        `Images are too large (${formatMB(selectedTotal)} in total). Please choose fewer or smaller images.`,
        { duration: 8000 }
      );
    }

    setImages(selected);
  }

  async function onSubmit(values: PostInput) {
    if (isTooLarge) {
      toast.error("The images are too large. Please choose fewer or smaller images.");
      return;
    }

    const result = await createPost({ ...values, images });

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success("Post created!");
    router.push("/");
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

      <div className="flex flex-col gap-2">
        <label htmlFor="images" className="text-sm font-medium text-zinc-300">
          Images (optional, up to {MAX_IMAGES})
        </label>
        <input
          id="images"
          type="file"
          accept="image/*"
          multiple
          onChange={handleImagesChange}
          className="text-sm text-zinc-300 file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-1.5 file:text-sm file:font-medium file:text-zinc-900 hover:file:bg-zinc-200"
        />

        {images.length > 0 && !isTooLarge && (
          <p className="text-xs text-zinc-400">
            {images.length} image{images.length > 1 ? "s" : ""} selected ·{" "}
            {formatMB(totalBytes)} total
          </p>
        )}

        {isTooLarge && (
          <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
            Images are too large: {formatMB(totalBytes)} in total. The limit is
            about 0.9 MB, so publishing will fail. Please choose fewer or smaller
            images.
          </p>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting || isTooLarge}
          className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting ? "Publishing..." : "Publish"}
        </button>
      </div>
    </form>
  );
}