import Image from "next/image";

import { ContentText } from "@/components/content-text";
import type { Photo } from "@/content";

type PhotoSlotProps = {
  photo: Photo;
  /** How wide the slot is on each screen size, so phones get a smaller file. */
  sizes: string;
  /** Load the photo straight away, for the first photo on a page. */
  preload?: boolean;
  /**
   * For a slot too small to say what the photo will show, such as one beside
   * a few lines. Until the photo exists, its panel only says one is to come;
   * what it will show is still read aloud.
   */
  small?: boolean;
};

/**
 * A photo at a fixed shape. Until the photo exists, a labelled panel holds
 * its place and says what the photo will show.
 */
export function PhotoSlot({
  photo,
  sizes,
  preload = false,
  small = false,
}: PhotoSlotProps) {
  const { description, aspectRatio, src } = photo;

  return (
    <div
      className="relative overflow-hidden rounded-panel bg-photo-tint"
      style={{ aspectRatio: `${aspectRatio.width} / ${aspectRatio.height}` }}
      {...(src
        ? {}
        : { role: "img", "aria-label": `Photo to come: ${description}` })}
    >
      {src ? (
        <Image
          src={src}
          alt={description}
          fill
          sizes={sizes}
          preload={preload}
          className="object-cover"
        />
      ) : small ? (
        <div className="flex h-full items-center justify-center p-snug text-center">
          <span className="text-label font-bold">Photo to come</span>
        </div>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-snug p-gutter text-center">
          <span className="text-label font-bold uppercase">Photo to come</span>
          <span className="text-label">
            <ContentText value={description} />
          </span>
        </div>
      )}
    </div>
  );
}
