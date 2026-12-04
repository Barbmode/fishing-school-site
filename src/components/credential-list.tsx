import { ContentText, PlaceholderMark } from "@/components/content-text";
import type { Credentials } from "@/content";

/**
 * The school's credentials, one per line, in content order.
 *
 * The live site only ever gets the confirmed ones (the content module leaves
 * the rest out). A preview also gets those not confirmed yet, so the owner
 * can check them: they are highlighted like a placeholder and followed by
 * the content's words for "not confirmed yet", so nobody mistakes them for
 * true.
 */
export function CredentialList({
  credentials: { credentials, notConfirmed },
}: {
  credentials: Credentials;
}) {
  return (
    <ul className="flex list-disc flex-col gap-tight pl-gutter">
      {credentials.map(({ credential, confirmed }, index) => (
        <li key={index}>
          {confirmed ? (
            <ContentText value={credential} />
          ) : (
            <PlaceholderMark>
              <ContentText value={credential} />{" "}
              <ContentText value={notConfirmed} />
            </PlaceholderMark>
          )}
        </li>
      ))}
    </ul>
  );
}
