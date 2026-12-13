"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

interface Props {
  initialQ: string;
  initialStatus: string;
}

export default function ItemsSearch({ initialQ, initialStatus }: Props) {
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState(initialStatus);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status && status !== "all") params.set("status", status);
    router.push(`/dashboard/items?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="neu p-4 flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#7f8c8d]" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="جستجو بر اساس شماره درخواست، کد کالا، نوع کالا..."
          className="neu-input pr-11"
        />
      </div>

      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="neu-input w-full sm:w-40"
      >
        <option value="all">همه</option>
        <option value="active">فعال</option>
        <option value="archived">بایگانی</option>
      </select>

      <button type="submit" className="neu-btn-primary px-6 py-2.5">
        جستجو
      </button>
    </form>
  );
}
