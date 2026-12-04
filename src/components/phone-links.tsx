import type { SiteSettings } from "@/content";

type PhoneLinksProps = {
  phone: SiteSettings["phone"];
  /** The style of the paragraph holding the links. */
  className?: string;
  /** The style of each link. */
  linkClassName: string;
};

/**
 * "Call" and "Text" links to the school's phone, which open the visitor's
 * phone or messages app. Nothing while the number is still a placeholder,
 * since there is nothing to dial yet.
 */
export function PhoneLinks({ phone, className, linkClassName }: PhoneLinksProps) {
  if (!phone.dial) return null;

  // Screen readers hear each link on its own, so its name carries the number.
  const number = <span className="sr-only"> {phone.display}</span>;

  return (
    <p className={className}>
      <a href={`tel:${phone.dial}`} className={linkClassName}>
        Call{number}
      </a>
      <a href={`sms:${phone.dial}`} className={linkClassName}>
        Text{number}
      </a>
    </p>
  );
}
