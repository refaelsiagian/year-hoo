import { Suspense } from "react";
import type { Metadata } from "next";
import CommunityClient from "@/components/CommunityClient";

export const metadata: Metadata = {
  title: "Komunitas | Year!hoo",
  description:
    "Ruang berbagi cerita, hobi, showcase planner & jurnal, serta kutipan produk favorit di Komunitas Year!hoo.",
};

export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-gray-500">
          Memuat Komunitas Year!hoo...
        </div>
      }
    >
      <CommunityClient />
    </Suspense>
  );
}
