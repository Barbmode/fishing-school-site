import Image from "next/image";

import type { Photo } from "@/content";

type PhotoSlotProps = {
  photo: Photo;
  /** How wide the slot is on each screen size, so phones get a smaller file. */
  sizes: string;
  /** Load the photo straight away, for the first photo on a page. */
  preload?: boolean;
};

/**
 * A photo at a fixed shape. Until the photo exists, a labelled panel holds
 * its place and says what the photo will show.
 */
export function PhotoSlot({ photo, sizes, preload = false }: PhotoSlotProps) {
  const { description, aspectRatio, src } = photo;
  const shape = { aspectRatio: `${aspectRatio.width} / ${aspectRatio.height}` };

  if (src) {
    return (
      <div
        className="relative overflow-hidden rounded-panel bg-photo-tint"
        style={shape}
      >
        <Image
          src={src}
          alt={description}
          fill
          sizes={sizes}
          preload={preload}
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`Photo to come: ${description}`}
      className="flex flex-col items-center justify-center gap-snug rounded-panel bg-photo-tint p-gutter text-center"
      style={shape}
    >
      <span className="text-label font-bold uppercase">Photo to come</span>
      <span className="text-label">{description}</span>
    </div>
  );
}
