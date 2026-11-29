export type PostTopic = "Cerita" | "Hobi" | "Showcase" | "Info Admin";

export interface CommunityProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: "user" | "admin";
}

export interface CommunityPost {
  id: string;
  user_id: string;
  topic: PostTopic;
  content: string;
  image_url: string | null;
  quoted_product_id: number | null;
  created_at: string;
  profiles: CommunityProfile | null;
}

export const PUBLIC_TOPICS: PostTopic[] = ["Cerita", "Hobi", "Showcase"];
export const ALL_TOPICS: PostTopic[] = ["Cerita", "Hobi", "Showcase", "Info Admin"];

export function formatPostTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 60) return "Baru saja";
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} menit lalu`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} jam lalu`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)} hari lalu`;

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
