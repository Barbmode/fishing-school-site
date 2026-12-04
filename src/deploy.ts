/**
 * The deploy a build of the site is for, as Netlify's build variables say:
 *
 * - `CONTEXT`: "production" for the live site; "deploy-preview",
 *   "branch-deploy" or "dev" for anything else.
 * - `URL`: the site's main address, its own domain once one is added in
 *   Netlify and its netlify.app address until then.
 * - `DEPLOY_PRIME_URL`: the address of this deploy itself, such as a deploy
 *   preview's.
 *
 * Away from Netlify, such as under `next dev` or in the browser tests, none
 * is set unless given.
 */
export type NetlifyBuild = {
  CONTEXT?: string;
  URL?: string;
  DEPLOY_PRIME_URL?: string;
};

export type Deploy = {
  /** The address its pages name themselves by, like https://example.com. */
  address: string;
  /**
   * Whether it is something other than the live site, such as a deploy
   * preview. Search engines are always kept away from one.
   */
  isPreview: boolean;
};

/** Where `next dev` serves the site, for builds away from Netlify. */
const nextDevAddress = "http://localhost:3000";

/**
 * The deploy a build is for. The live site is named by the site's main
 * address. Anything else Netlify builds is a preview, named by its own
 * address, so its pages' link previews show it rather than the live site.
 * Away from Netlify, the build follows the switch like the live site, at the
 * address given in `URL`, or `next dev`'s.
 */
export function deployFrom({
  CONTEXT,
  URL: main,
  DEPLOY_PRIME_URL: own,
}: NetlifyBuild): Deploy {
  if (!CONTEXT) {
    return { address: origin(main || nextDevAddress), isPreview: false };
  }
  if (CONTEXT === "production") {
    return { address: origin(main ?? ""), isPreview: false };
  }
  return { address: origin(own || main || ""), isPreview: true };
}

/** An address's start, such as https://example.com, with no path or last slash. */
function origin(address: string) {
  return new URL(address).origin;
}

/**
 * The deploy this build is for. next.config.ts writes Netlify's build
 * variables into the site when it is built, so a page the live server builds
 * again on its own (see src/components/until-next-school-day.ts) says the
 * same, whatever the server's own environment has in it.
 */
export const thisDeploy: Deploy = deployFrom({
  CONTEXT: process.env.CONTEXT,
  URL: process.env.URL,
  DEPLOY_PRIME_URL: process.env.DEPLOY_PRIME_URL,
});
