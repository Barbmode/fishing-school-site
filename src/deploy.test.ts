import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { deployFrom } from "./deploy.ts";

const main = "https://www.fishing-school.example";
const preview = "https://deploy-preview-42--fishing-school.netlify.app";

describe("the deploy a build is for", () => {
  test("is the live site in Netlify's production builds, named by the site's main address", () => {
    assert.deepEqual(
      deployFrom({ CONTEXT: "production", URL: main, DEPLOY_PRIME_URL: preview }),
      { address: main, isPreview: false },
    );
  });

  test("is a preview in a Netlify deploy preview, named by its own address", () => {
    assert.deepEqual(
      deployFrom({
        CONTEXT: "deploy-preview",
        URL: main,
        DEPLOY_PRIME_URL: preview,
      }),
      { address: preview, isPreview: true },
    );
  });

  test("is a preview in every other Netlify build, such as a branch deploy", () => {
    const branch = "https://some-branch--fishing-school.netlify.app";
    for (const CONTEXT of ["branch-deploy", "dev"]) {
      assert.deepEqual(
        deployFrom({ CONTEXT, URL: main, DEPLOY_PRIME_URL: branch }),
        { address: branch, isPreview: true },
        CONTEXT,
      );
    }
  });

  test("is a preview named by the main address when Netlify gives no address of its own", () => {
    assert.deepEqual(
      deployFrom({ CONTEXT: "deploy-preview", URL: main, DEPLOY_PRIME_URL: "" }),
      { address: main, isPreview: true },
    );
  });

  test("away from Netlify, follows the switch like the live site, at the address given or next dev's", () => {
    assert.deepEqual(deployFrom({ URL: main }), {
      address: main,
      isPreview: false,
    });
    assert.deepEqual(deployFrom({ CONTEXT: "", URL: "", DEPLOY_PRIME_URL: "" }), {
      address: "http://localhost:3000",
      isPreview: false,
    });
  });

  test("keeps only the address's start, with no path or last slash", () => {
    assert.deepEqual(
      deployFrom({ CONTEXT: "production", URL: `${main}/some/page/` }),
      { address: main, isPreview: false },
    );
  });
});
