"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deletePost } from "@/actions/delete-post";
import { Button } from "@/components/button";

export default function DeletePostButton({
  postId,
  size = "md",
}: {
  postId: number;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;

    setIsDeleting(true);
    const result = await deletePost(postId);

    if (result.error) {
      toast.error(result.error);
      setIsDeleting(false);
      return;
    }

    toast.success("Post deleted");
    router.push("/");
    router.refresh();
  };

  return (
    <Button
      variant="danger"
      size={size}
      onClick={handleDelete}
      disabled={isDeleting}
    >
      {isDeleting ? "Deleting..." : "Delete"}
    </Button>
  );
}