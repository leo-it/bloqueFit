const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "drive.google.com",
  "www.drive.google.com",
]);

const PRIVATE_HOST =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|0\.0\.0\.0|\[::1\])/i;

export type ParsedVideoUrl = {
  href: string;
  embedUrl: string;
};

function youtubeId(url: URL): string | null {
  if (url.hostname === "youtu.be" || url.hostname === "www.youtu.be") {
    const id = url.pathname.replace("/", "").split("/")[0];
    return id || null;
  }
  if (url.pathname.startsWith("/embed/")) {
    return url.pathname.split("/")[2] ?? null;
  }
  if (url.pathname.startsWith("/shorts/")) {
    return url.pathname.split("/")[2] ?? null;
  }
  return url.searchParams.get("v");
}

function driveId(url: URL): string | null {
  const fileMatch = url.pathname.match(/\/file\/d\/([^/]+)/);
  if (fileMatch?.[1]) {
    return fileMatch[1];
  }
  return url.searchParams.get("id");
}

export function parseVideoUrl(raw: string): ParsedVideoUrl {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("VIDEO_URL_EMPTY");
  }
  const lowered = trimmed.toLowerCase();
  if (
    lowered.startsWith("javascript:") ||
    lowered.startsWith("data:") ||
    lowered.startsWith("file:") ||
    lowered.startsWith("vbscript:")
  ) {
    throw new Error("VIDEO_URL_UNSAFE_SCHEME");
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("VIDEO_URL_INVALID");
  }
  if (url.protocol !== "https:") {
    throw new Error("VIDEO_URL_HTTPS_REQUIRED");
  }
  if (PRIVATE_HOST.test(url.hostname) || /^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname)) {
    throw new Error("VIDEO_URL_HOST_FORBIDDEN");
  }
  if (!ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error("VIDEO_URL_HOST_NOT_ALLOWED");
  }
  if (url.hostname.includes("youtube") || url.hostname.includes("youtu.be")) {
    const id = youtubeId(url);
    if (!id || !/^[\w-]{11}$/.test(id)) {
      throw new Error("VIDEO_URL_YOUTUBE_ID_INVALID");
    }
    return {
      href: `https://www.youtube.com/watch?v=${id}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    };
  }
  const id = driveId(url);
  if (!id || !/^[\w-]+$/.test(id)) {
    throw new Error("VIDEO_URL_DRIVE_ID_INVALID");
  }
  return {
    href: `https://drive.google.com/file/d/${id}/view`,
    embedUrl: `https://drive.google.com/file/d/${id}/preview`,
  };
}

export function isAllowedVideoUrl(raw: string): boolean {
  try {
    parseVideoUrl(raw);
    return true;
  } catch {
    return false;
  }
}
