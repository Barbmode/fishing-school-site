// Stands in for where the site sends email sign-ups (EMAIL_SIGNUP_URL), so
// the browser tests can see what the site sends without sending it anywhere.
// It keeps everything it is sent and lists it at GET /received. It refuses
// an email address that starts with "refused", as a destination that is
// down would.
//
// Usage: node tests/e2e/stub-signup-destination.ts <port>
import { createServer } from "node:http";

import type { ReceivedSignup } from "./servers.ts";

const [port] = process.argv.slice(2);
const received: ReceivedSignup[] = [];

createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/received") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(received));
    return;
  }
  if (request.method !== "POST") {
    response.writeHead(405).end();
    return;
  }

  let text = "";
  for await (const chunk of request) text += chunk;
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    // Kept as sent, so a test can see it wasn't JSON.
    body = text;
  }
  received.push({ contentType: request.headers["content-type"] ?? "", body });

  const email =
    typeof body === "object" && body !== null && "email" in body
      ? String(body.email)
      : "";
  response.writeHead(email.startsWith("refused") ? 500 : 200).end();
}).listen(Number(port));
