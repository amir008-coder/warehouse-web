"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";

interface Props {
  userId: string;
  username: string;
}

export default function DeleteUserButton({ userId, username }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `آیا از حذف کاربر «${username}» مطمئن هستید؟`
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users?id=${userId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "خطا در حذف کاربر");
        return;
      }

      router.refresh();
    } catch {
      alert("خطا در برقراری ارتباط");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="text-[#e74c3c] hover:bg-red-50 p-1.5 rounded-lg transition-colors"
      title="حذف کاربر"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Trash2 className="w-4 h-4" />
      )}
    </button>
  );
}
