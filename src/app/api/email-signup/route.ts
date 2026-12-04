import { content } from "@/content";
import { isEmailAddress } from "@/email-signup";

/**
 * The email sign-up handler, where the "Email me new dates" form sends an
 * email address. It sends the address on to EMAIL_SIGNUP_URL, which is set
 * on the host (Netlify), never in this repo, as a POST with the JSON body
 * `{"email": "…"}`. Where sign-ups are kept is up to whatever is there.
 *
 * It takes a JSON body holding an email address and nothing else. While
 * the emailCapture site setting is off it takes nothing, so no address can
 * be collected while the form isn't shown.
 */
export async function POST(request: Request) {
  if (!content.siteSettings().emailCapture) {
    return answer(404, "Email sign-up is switched off.");
  }

  const email = emailFrom(await bodyOf(request));
  if (email === null) {
    return answer(400, 'Send an email address, and nothing else, as JSON: {"email": "…"}.');
  }

  const destination = process.env.EMAIL_SIGNUP_URL;
  if (!destination || !isWebAddress(destination)) {
    // Written to the host's function log, for whoever runs the site.
    console.error(
      "Email sign-up: EMAIL_SIGNUP_URL must be set to the web address sign-ups go to, starting with https://. The address wasn't kept.",
    );
    return answer(503, "Email sign-up isn't set up yet.");
  }

  try {
    const response = await fetch(destination, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
      // A destination that doesn't answer fails the sign-up, rather than
      // leaving the visitor waiting.
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error(
        `Email sign-up: EMAIL_SIGNUP_URL answered ${response.status}. The address wasn't kept.`,
      );
      return answer(502, "The sign-up couldn't be kept.");
    }
  } catch (error) {
    console.error(
      `Email sign-up: EMAIL_SIGNUP_URL couldn't be reached (${String(error)}). The address wasn't kept.`,
    );
    return answer(502, "The sign-up couldn't be kept.");
  }

  return answer(200);
}

/** The request's JSON body, or undefined if it has none. */
async function bodyOf(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return undefined;
  }
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/**
 * The email address in a body that holds one and nothing else, without
 * spaces around it, or null.
 */
function emailFrom(body: unknown): string | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null;
  }
  const fields = Object.keys(body);
  if (fields.length !== 1 || fields[0] !== "email") return null;
  const { email } = body as { email: unknown };
  if (typeof email !== "string") return null;
  const trimmed = email.trim();
  return isEmailAddress(trimmed) ? trimmed : null;
}

/**
 * Whether a destination is a web address to send to: one starting with
 * https://, so addresses are never sent unencrypted. The one exception is
 * http:// to this same computer, which is where the browser tests run their
 * stand-in destination.
 */
function isWebAddress(value: string) {
  try {
    const { protocol, hostname } = new URL(value);
    return (
      protocol === "https:" ||
      (protocol === "http:" &&
        (hostname === "localhost" || hostname === "127.0.0.1"))
    );
  } catch {
    return false;
  }
}

function answer(status: number, error?: string) {
  return Response.json(error ? { error } : { ok: true }, { status });
}
