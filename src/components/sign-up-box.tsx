import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { solidButton } from "@/components/link-styles";
import { lowestStartingPrice, type ClassVersion } from "@/content";

type SignUpBoxProps = {
  versions: readonly ClassVersion[];
  /** The id of "Pick your class", where the button goes when there are several versions. */
  pickYourClassId: string;
};

const label = "See dates and sign up";

/**
 * The way to sign up, always in view on a class page: a bar pinned to the
 * bottom of the screen on a phone, and a box beside the main column on
 * desktop. It shows the lowest starting price. With one class version its
 * button goes straight to that version's dates; with several it goes to
 * "Pick your class" to choose one.
 *
 * The bar is sticky, not fixed, so at the end of the page it stops above the
 * footer instead of covering it (and on a page shorter than the screen it
 * sits just above the footer). For that it must be the last thing in the
 * page's layout, and nothing around it may clip overflow. On a phone it
 * reaches out over its parent's `px-gutter` padding to span the screen, so
 * the parent must have that padding. While it is pinned, globals.css keeps
 * the link with keyboard focus scrolled clear of it (`data-pinned-bar`).
 */
export function SignUpBox({ versions, pickYourClassId }: SignUpBoxProps) {
  const price = lowestStartingPrice(versions);
  const button = `grow justify-center ${solidButton}`;

  return (
    <section
      aria-label="Sign up"
      data-pinned-bar
      className="sticky bottom-flush -mx-gutter flex items-center gap-gutter border-t border-rule bg-ground px-gutter py-snug desktop:top-stack desktop:bottom-auto desktop:mx-flush desktop:flex-col desktop:items-stretch desktop:rounded-panel desktop:border desktop:p-gutter"
    >
      {price && (
        <p className="font-bold">
          From <ContentText value={price.display} />
        </p>
      )}
      {versions.length === 1 ? (
        <ContentLink value={versions[0].signUpUrl} className={button}>
          {label}
        </ContentLink>
      ) : (
        <a href={`#${pickYourClassId}`} className={button}>
          {label}
        </a>
      )}
    </section>
  );
}
