import { ContentText } from "@/components/content-text";
import { isPlaceholder } from "@/content";

/**
 * The one solid button: "See all dates", to the sign-up platform. While the
 * sign-up address is still a placeholder, it shows the placeholder instead of
 * linking anywhere.
 */
export function SeeAllDates({ signUpUrl }: { signUpUrl: string }) {
  const look =
    "inline-flex min-h-touch items-center gap-snug rounded-button bg-ink px-gutter font-bold text-ground";

  if (isPlaceholder(signUpUrl)) {
    return (
      <span className={look}>
        See all dates <ContentText value={signUpUrl} />
      </span>
    );
  }
  return (
    <a href={signUpUrl} className={look}>
      See all dates
    </a>
  );
}
