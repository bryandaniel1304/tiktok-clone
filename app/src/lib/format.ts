import type { Video } from "../types";

const numberId = new Intl.NumberFormat("id-ID");

export function formatCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value >= 1_000_000_000) return `${numberId.format(Number((value / 1_000_000_000).toFixed(1)))} M`;
  if (value >= 1_000_000) return `${numberId.format(Number((value / 1_000_000).toFixed(1)))} jt`;
  if (value >= 1_000) return `${numberId.format(Number((value / 1_000).toFixed(1)))} rb`;
  return numberId.format(value);
}

export function clockNow(): string {
  return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" }).format(new Date());
}

export function hashCode(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

export function extractHashtags(text: string): string[] {
  const found = text.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  return [...new Set(found.map((tag) => tag.toLowerCase()))];
}

/** Normalise explicit hashtags + hashtags typed inside the caption into one de-duplicated list. */
export function normalizeHashtags(caption: string, extra: string[]): string[] {
  const fromCaption = extractHashtags(caption);
  const fromExtra = extra
    .map((tag) => `#${tag.replace(/^#/, "").toLowerCase()}`)
    .filter((tag) => tag.length > 1);
  return [...new Set([...fromCaption, ...fromExtra])];
}

export function searchVideos(videos: Video[], query: string): Video[] {
  const q = query.trim().toLowerCase();
  if (!q) return videos;
  const plain = q.replace(/^#/, "");
  return videos.filter((video) => {
    const haystack = `${video.caption} ${video.hashtags.join(" ")} ${video.category} ${video.location}`.toLowerCase();
    return haystack.includes(plain);
  });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
