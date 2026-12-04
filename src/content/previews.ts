/**
 * Whether the site was built as a preview, which shows the owner facts that
 * are not confirmed yet (highlighted, so nobody mistakes them for true), or
 * as the live site, which never shows them.
 *
 * Netlify says which kind of build it is running in CONTEXT:
 * "deploy-preview" for a pull request's preview, "branch-deploy" for a
 * branch's own preview, and "production" for the live site. Only the first
 * two are previews. Anything else, including no CONTEXT at all, counts as
 * the live site: when unsure, hide.
 *
 * The site reads CONTEXT as BUILD_CONTEXT, which next.config.ts fixes into
 * the build, so a page the live server builds again later on its own gives
 * the same answer as the build did.
 */
export function isPreviewBuild(buildContext: string | undefined) {
  return buildContext === "deploy-preview" || buildContext === "branch-deploy";
}
