"use client";

import { useActionState, useId, type ReactNode } from "react";

import { outlineButton } from "@/components/link-styles";
import { emailSignupHref } from "@/navigation";

type EmailCaptureFormProps = {
  /** The field's label. */
  label: ReactNode;
  /** The id of the line saying how the address is used, which describes the field. */
  describedBy: string;
  /** What the form says once the address is sent. */
  confirmation: ReactNode;
  /** What the form says when the address couldn't be sent. */
  failure: ReactNode;
};

/** How the last try went, and the address to show in the field after it. */
type Sent = { result: "none" | "sent" | "failed"; email: string };

const notSentYet: Sent = { result: "none", email: "" };

/**
 * The "Email me new dates" form: one email field and a button. It sends the
 * address to the site's email sign-up handler, then says clearly whether
 * that worked. After a failure the address stays in the field, to try again.
 *
 * Only an email address is asked for, never a phone number.
 */
export function EmailCaptureForm({
  label,
  describedBy,
  confirmation,
  failure,
}: EmailCaptureFormProps) {
  const [sent, send] = useActionState(sendEmail, notSentYet);
  const fieldId = useId();

  return (
    <div>
      <form action={send} className="flex flex-col gap-snug">
        <label htmlFor={fieldId} className="font-bold">
          {label}
        </label>
        <div className="flex flex-col gap-snug desktop:flex-row">
          <input
            id={fieldId}
            name="email"
            type="email"
            required
            autoComplete="email"
            // React empties the field once the form is sent, then fills it
            // with this: nothing after it worked, the address after it failed.
            defaultValue={sent.email}
            aria-describedby={describedBy}
            className="min-h-touch min-w-0 grow rounded-button border border-ink bg-ground px-snug"
          />
          <button type="submit" className={`justify-center ${outlineButton}`}>
            Email me new dates
          </button>
        </div>
      </form>
      {/* Both are on the page from the start, so screen readers announce what appears in them. */}
      <div role="status">
        {sent.result === "sent" && <p className={message}>{confirmation}</p>}
      </div>
      <div role="alert">
        {sent.result === "failed" && <p className={message}>{failure}</p>}
      </div>
    </div>
  );
}

// Spaced from the form by itself, so the empty regions take no room.
const message =
  "mt-stack rounded-panel border border-ink bg-ground p-stack font-bold";

/** Sends the address in the form to the handler, and says how it went. */
async function sendEmail(_last: Sent, form: FormData): Promise<Sent> {
  const email = String(form.get("email") ?? "");
  try {
    const response = await fetch(emailSignupHref, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (response.ok) return { result: "sent", email: "" };
  } catch {
    // The handler couldn't be reached, such as when the visitor is offline.
  }
  return { result: "failed", email };
}
