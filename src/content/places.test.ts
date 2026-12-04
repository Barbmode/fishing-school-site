import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  contentWith,
  subjectFile,
  validFiles,
  validLocations,
} from "./test-content.ts";

/** Valid content with one change: these files instead. */
function withFiles(files: Readonly<Record<string, string>>) {
  return contentWith({ ...validFiles, ...files });
}

/** A gear subject file whose `location` line says this instead, or has none. */
function gearAt(location: string | null) {
  const file = subjectFile("Gear", ["adults"]);
  return location === null
    ? file.replace(/^location:.*\n/m, "")
    : file.replace(/^location:.*$/m, `location: ${location}`);
}

const ramp = {
  id: "ramp",
  name: "Picnic Island boat ramp",
  address: "7409 Picnic Island Blvd, Tampa, FL 33616",
  parking: "Free parking beside the ramp.",
};
const park = {
  id: "park",
  name: "Fort De Soto Park",
  address: "3500 Pinellas Bayway S, Tierra Verde, FL 33715",
  parking: "Pay at the gate.",
};

describe("places where classes meet", () => {
  test("load in content order, each with a name, an address and a parking note", () => {
    assert.deepEqual(contentWith(validFiles).locations(), [ramp, park]);
  });

  test("come with their words for the Where we meet page, the home page and class pages", () => {
    assert.deepEqual(contentWith(validFiles).locationsPage(), {
      title: "Where we meet",
      intro: "Classes meet at these places.",
      parkingLabel: "Parking",
      mapLink: "Open in maps",
      home: {
        heading: "Where we meet",
        photo: {
          description: "A map of the places where classes meet",
          aspectRatio: { width: 3, height: 2 },
        },
        link: "Directions and parking",
      },
      classPage: { heading: "Where it meets", link: "Directions and parking" },
    });
  });

  test("can be just one", () => {
    const content = withFiles({
      "content/locations.yaml": validLocations.replace(
        /^ {2}- id: park[\s\S]*$/m,
        "",
      ),
    });

    assert.deepEqual(content.locations(), [ramp]);
    assert.doesNotThrow(() => content.validate());
  });

  test("an address can be a placeholder until it is known", () => {
    const content = withFiles({
      "content/locations.yaml": validLocations.replace(
        "address: 3500 Pinellas Bayway S, Tierra Verde, FL 33715",
        'address: "[ADDRESS: PARK]"',
      ),
    });

    assert.equal(content.locations()[1].address, "[ADDRESS: PARK]");
  });

  describe("bad places fail with a plain message naming the file and the field", () => {
    test("two places with the same id", () => {
      const content = withFiles({
        "content/locations.yaml": validLocations.replace("id: park", "id: ramp"),
      });

      assert.throws(() => content.validate(), {
        message:
          /locations\.yaml: "locations\.1\.id" repeats "ramp"; give each place its own id\./,
      });
    });

    test("an id that isn't small letters, numbers and hyphens", () => {
      const content = withFiles({
        "content/locations.yaml": validLocations.replace(
          "id: park",
          "id: Fort De Soto",
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /locations\.yaml: "locations\.1\.id" must be written in small letters, numbers and hyphens, like "picnic-island"\./,
      });
    });

    test("a place with no parking note", () => {
      const content = withFiles({
        "content/locations.yaml": validLocations.replace(
          "    parking: Pay at the gate.\n",
          "",
        ),
      });

      assert.throws(() => content.validate(), {
        message: /locations\.yaml: "locations\.1\.parking" is missing\./,
      });
    });

    test("no places at all", () => {
      const content = withFiles({
        "content/locations.yaml": validLocations.replace(
          /^locations:[\s\S]*$/m,
          "locations: []\n",
        ),
      });

      assert.throws(() => content.validate(), {
        message: /locations\.yaml: "locations" needs at least one place\./,
      });
    });

    test("a home page map photo that doesn't exist", () => {
      const content = withFiles({
        "content/locations.yaml": validLocations.replace(
          '    aspectRatio: "3:2"\n',
          '    aspectRatio: "3:2"\n    src: /photos/map.jpg\n',
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /locations\.yaml: "home\.photo\.src" points at \/photos\/map\.jpg, but there is no such file in the public folder\./,
      });
    });

    test("a missing places file", () => {
      const withoutPlaces = { ...validFiles };
      delete withoutPlaces["content/locations.yaml"];

      assert.throws(() => contentWith(withoutPlaces).validate(), {
        message: /locations\.yaml: this file is missing\./,
      });
    });
  });
});

describe("where a class meets", () => {
  test("is the place its file names by id", () => {
    const content = withFiles({ "content/subjects/gear.yaml": gearAt("park") });

    assert.deepEqual(content.subject("gear")?.location, park);
  });

  test("can be a placeholder until it is decided", () => {
    const content = withFiles({
      "content/subjects/gear.yaml": gearAt('"[LOCATION]"'),
    });

    assert.deepEqual(content.subject("gear")?.location, {
      placeholder: "[LOCATION]",
    });
    assert.doesNotThrow(() => content.validate());
  });

  describe("fails with a plain message naming the file and the field", () => {
    test("a place that doesn't exist, listing the ids there are", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": gearAt("marina"),
      });

      assert.throws(() => content.validate(), {
        message:
          /subjects\/gear\.yaml: "location" is "marina", but no place in \S*content\/locations\.yaml has that id\. The ids there are "ramp", "park"\./,
      });
    });

    test("no place", () => {
      const content = withFiles({ "content/subjects/gear.yaml": gearAt(null) });

      assert.throws(() => content.validate(), {
        message:
          /subjects\/gear\.yaml: "location" is missing\. Give the id of the place this class meets in content\/locations\.yaml, such as "picnic-island", or a placeholder such as \[LOCATION\]\./,
      });
    });

    for (const location of ["Picnic Island", "2", "true"]) {
      test(`a place written as ${location}`, () => {
        const content = withFiles({
          "content/subjects/gear.yaml": gearAt(location),
        });

        assert.throws(() => content.validate(), {
          message:
            /subjects\/gear\.yaml: "location" must be the id of a place in content\/locations\.yaml, such as "picnic-island", or a placeholder such as \[LOCATION\]\./,
        });
      });
    }

    test("an empty place", () => {
      const content = withFiles({ "content/subjects/gear.yaml": gearAt("") });

      assert.throws(() => content.validate(), {
        message: /subjects\/gear\.yaml: "location" is empty\./,
      });
    });

    test("while the places file has a problem of its own, that problem is told instead", () => {
      const content = withFiles({
        "content/locations.yaml": validLocations.replace("id: park", "id: ramp"),
        "content/subjects/gear.yaml": gearAt("marina"),
      });

      assert.throws(() => content.validate(), (error: Error) => {
        assert.match(error.message, /repeats "ramp"/);
        assert.doesNotMatch(error.message, /"marina"/);
        return true;
      });
    });
  });

  test("a placeholder place is in the placeholder list, so no class launches without one", () => {
    const found = withFiles({
      "content/subjects/gear.yaml": gearAt('"[LOCATION]"'),
    })
      .placeholders()
      .filter(({ file }) => file.endsWith("gear.yaml"));

    assert.deepEqual(
      found.map(({ field, placeholder }) => ({ field, placeholder })),
      [{ field: "location", placeholder: "[LOCATION]" }],
    );
  });
});
