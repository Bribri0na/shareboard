"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { commentSchema, type CommentInput } from "@/lib/schemas";
import { createComment } from "@/actions/create-comment";

type ReplyFormProps = {
  postId: number;
  slug: string;
  parentId: number;
};

export default function ReplyForm({ postId, slug, parentId }: ReplyFormProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CommentInput>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: "" },
  });

  async function onSubmit(values: CommentInput) {
    const result = await createComment(postId, slug, values, parentId);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success("Reply posted!");
    reset();
    setIsOpen(false);
    router.refresh();
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="text-sm font-medium text-gray-600 hover:underline"
      >
        Reply
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-3 flex flex-col gap-2">
      <textarea
        rows={2}
        placeholder="Write a reply..."
        {...register("content")}
        className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
      />
      {errors.content && (
        <p className="text-sm text-red-600">{errors.content.message}</p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            reset();
            setIsOpen(false);
          }}
          className="rounded-lg border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-black px-3 py-1 text-sm text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {isSubmitting ? "Posting..." : "Post reply"}
        </button>
      </div>
    </form>
  );
}