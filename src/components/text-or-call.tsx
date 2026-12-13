import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhoneLinks } from "@/components/phone-links";
import type { SiteSettings } from "@/content";

/**
 * "Text or call" and the school's number, then links to call and to text
 * it once the number is real: in the footer, and in the box that closes the
 * home page.
 */
export function TextOrCall({ phone }: { phone: SiteSettings["phone"] }) {
  return (
    <>
      <p>
        Text or call <ContentText value={phone.display} />
      </p>
      <PhoneLinks phone={phone} className="flex gap-gutter" linkClassName={textLink} />
    </>
  );
}
