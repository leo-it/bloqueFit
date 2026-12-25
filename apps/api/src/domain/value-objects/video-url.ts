import { parseVideoUrl } from "@bloquefit/shared";
import { ValidationError } from "../errors/domain-error";

export class VideoUrl {
  private constructor(
    readonly href: string,
    readonly embedUrl: string,
  ) {}

  static create(raw: string): VideoUrl {
    try {
      const parsed = parseVideoUrl(raw);
      return new VideoUrl(parsed.href, parsed.embedUrl);
    } catch {
      throw new ValidationError("VIDEO_URL_INVALID");
    }
  }

  static optional(raw: string | null | undefined): VideoUrl | null {
    if (raw === undefined || raw === null || raw.trim() === "") {
      return null;
    }
    return VideoUrl.create(raw);
  }
}
