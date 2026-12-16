import Image from "next/image";
import type { CSSProperties } from "react";

import { ContentText } from "@/components/content-text";
import type { Photo, PhotoWithTwoShapes } from "@/content";

type PhotoSlotProps = {
  /** A photo with one shape, or with one for a phone and another for desktop. */
  photo: Photo | PhotoWithTwoShapes;
  /** How wide the slot is on each screen size, so phones get a smaller file. */
  sizes: string;
  /** Load the photo straight away, for the first photo on a page. */
  preload?: boolean;
  /**
   * For a slot too small to say what the photo will show, such as one beside
   * a few lines: on every screen, or only on a phone, for a slot that is
   * larger on desktop. Until the photo exists, its panel there only says one
   * is to come; what it will show is still read aloud.
   */
  small?: boolean | "on a phone";
  /**
   * The home page's top photo: edge to edge with square corners, and on
   * desktop capped in height so the headline under it is on the first
   * screen. Capped, it keeps its width and shows less top and bottom.
   */
  bleed?: boolean;
};

/**
 * A photo at a fixed shape, or at one shape on a phone and another on
 * desktop. Until the photo exists, a labelled panel holds its place and says
 * what the photo will show.
 */
export function PhotoSlot({
  photo,
  sizes,
  preload = false,
  small = false,
  bleed = false,
}: PhotoSlotProps) {
  const { description, aspectRatio, src } = photo;
  const { className, style } = shape(aspectRatio);

  return (
    <div
      className={`relative overflow-hidden bg-photo-tint ${bleed ? "w-full desktop:max-h-hero-photo desktop:min-h-hero-photo-least" : "rounded-panel"} ${className}`}
      style={style}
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
      ) : small === true ? (
        <div className="flex h-full items-center justify-center p-snug text-center">
          <span className="text-label font-bold">Photo to come</span>
        </div>
      ) : small === "on a phone" ? (
        <div className="flex h-full flex-col items-center justify-center gap-snug p-snug text-center desktop:p-gutter">
          <span className="text-label font-bold desktop:uppercase">
            Photo to come
          </span>
          <span className="hidden text-label desktop:block">
            <ContentText value={description} />
          </span>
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

type AspectRatio = Photo["aspectRatio"];

/** A shape as CSS writes it, such as "4 / 3". */
function ratio({ width, height }: AspectRatio) {
  return `${width} / ${height}`;
}

/**
 * The slot's shape: one for every screen, or the phone's shape changing to
 * desktop's at the desktop breakpoint.
 */
function shape(aspectRatio: AspectRatio | PhotoWithTwoShapes["aspectRatio"]): {
  className: string;
  style: CSSProperties;
} {
  if (!("phone" in aspectRatio)) {
    return { className: "", style: { aspectRatio: ratio(aspectRatio) } };
  }
  return {
    className: "aspect-(--phone-shape) desktop:aspect-(--desktop-shape)",
    style: {
      "--phone-shape": ratio(aspectRatio.phone),
      "--desktop-shape": ratio(aspectRatio.desktop),
    } as CSSProperties,
  };
}
