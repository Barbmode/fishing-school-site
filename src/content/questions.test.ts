import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { featuredQuestionLimit } from "./index.ts";
import {
  contentWith,
  validClasses,
  validFiles,
  validQuestions,
} from "./test-content.ts";

/** Content whose questions file is `questions`, the rest valid. */
function withQuestions(questions: string) {
  return contentWith({ ...validFiles, "content/questions.yaml": questions });
}

/** A valid questions file with these questions, all in one topic. */
function questionsFile(questions: string) {
  return `${validQuestions.slice(0, validQuestions.indexOf("topics:"))}topics:
  - topic: Before you come
    questions:
${questions}`;
}

/** One question in a questions file, featured or about a class if asked. */
function oneQuestion(
  text: string,
  { featured, class: subject }: { featured?: boolean; class?: string } = {},
) {
  return [
    `      - question: ${text}`,
    "        answer: An answer.",
    ...(featured === undefined ? [] : [`        featured: ${featured}`]),
    ...(subject === undefined ? [] : [`        class: ${subject}`]),
  ].join("\n");
}

describe("questions", () => {
  test("load grouped by topic, with the words around them", () => {
    assert.deepEqual(contentWith(validFiles).questions(), {
      title: "Questions",
      onHome: { heading: "Common questions" },
      onClassPage: { heading: "Questions about this class" },
      allQuestionsLink: "See all questions",
      topics: [
        {
          topic: "Before you come",
          questions: [
            {
              question: "Do I need a fishing license?",
              answer: ["Not for the class."],
              featured: true,
              class: "fishing",
            },
            {
              question: "What should I bring?",
              answer: ["Sunscreen and water.", "We provide the rest."],
              featured: false,
            },
          ],
        },
        {
          topic: "On the water",
          questions: [
            {
              question: "What if it rains?",
              answer: ["We move the class to another day."],
              featured: true,
            },
            {
              question: "Can I keep my catch?",
              answer: ["Most of it goes back."],
              featured: false,
              class: "fishing",
            },
          ],
        },
      ],
    });
  });

  test("an answer's paragraphs are split at blank lines, with each one's lines joined", () => {
    const content = withQuestions(
      questionsFile(`      - question: What should I bring?
        answer: |
          Sunscreen,
          water and a hat.

          We provide the rest.


          Ask if you're not sure.
`),
    );

    assert.deepEqual(content.questions().topics[0].questions[0].answer, [
      "Sunscreen, water and a hat.",
      "We provide the rest.",
      "Ask if you're not sure.",
    ]);
  });

  test("the featured questions are the ones switched on, in file order across topics", () => {
    assert.deepEqual(
      contentWith(validFiles)
        .featuredQuestions()
        .map(({ question }) => question),
      ["Do I need a fishing license?", "What if it rains?"],
    );
  });

  test("a class's questions are the ones about it, in file order across topics", () => {
    const content = contentWith(validFiles);

    assert.deepEqual(
      content.questionsAbout("fishing").map(({ question }) => question),
      ["Do I need a fishing license?", "Can I keep my catch?"],
    );
    assert.deepEqual(content.questionsAbout("gear"), []);
  });

  test(`up to ${featuredQuestionLimit} questions can be featured`, () => {
    const four = [1, 2, 3, 4]
      .map((n) => oneQuestion(`Question ${n}?`, { featured: true }))
      .join("\n");

    assert.equal(withQuestions(questionsFile(four)).featuredQuestions().length, 4);
  });

  test(`more than ${featuredQuestionLimit} featured questions fail with how many there are and the limit`, () => {
    const six = [1, 2, 3, 4, 5, 6]
      .map((n) => oneQuestion(`Question ${n}?`, { featured: n !== 3 }))
      .join("\n");

    assert.throws(() => withQuestions(questionsFile(six)).questions(), {
      name: "ContentError",
      message:
        /questions\.yaml: has 5 featured questions, but the home page shows at most 4\. Take "featured: true" off 1 of them: "Question 1\?", "Question 2\?", "Question 4\?", "Question 5\?", "Question 6\?"\./,
    });
  });

  test("a question about a class that doesn't exist fails, listing the classes", () => {
    const content = withQuestions(
      questionsFile(oneQuestion("Do I need a license?", { class: "fishin" })),
    );

    assert.throws(() => content.questions(), {
      message:
        /questions\.yaml: "topics\.0\.questions\.0\.class" is "fishin", which is not in the "subjects" list in content\/classes\.yaml\. It must be one of: fishing, running-a-boat, gear\./,
    });
  });

  test("is checked by the build with the rest of the content", () => {
    const content = withQuestions(
      questionsFile(oneQuestion("Do I need a license?", { class: "knots" })),
    );

    assert.throws(() => content.validate(), {
      message: /questions\.yaml: "topics\.0\.questions\.0\.class" is "knots"/,
    });
  });

  test("still checks the rest of the file when the classes list has a problem of its own", () => {
    const content = contentWith({
      ...validFiles,
      "content/classes.yaml": validClasses.replace("  - gear\n", "  - Gear\n"),
      "content/questions.yaml": questionsFile(
        `      - question: Do I need a license?
        featured: true
        class: knots
`,
      ),
    });

    assert.throws(() => content.validate(), (error: Error) => {
      assert.match(error.message, /classes\.yaml: "subjects\.2" must be written/);
      assert.match(
        error.message,
        /questions\.yaml: "topics\.0\.questions\.0\.answer" is missing/,
      );
      // The class can't be checked against a broken list, so it isn't.
      assert.doesNotMatch(error.message, /knots/);
      return true;
    });
  });

  describe("bad questions fail with a plain message naming the field", () => {
    const cases: { name: string; file: string; message: RegExp }[] = [
      {
        name: "a question with no answer",
        file: questionsFile("      - question: Do I need a license?\n"),
        message: /"topics\.0\.questions\.0\.answer" is missing/,
      },
      {
        name: "an empty answer",
        file: questionsFile(
          '      - question: Do I need a license?\n        answer: ""\n',
        ),
        message: /"topics\.0\.questions\.0\.answer" is empty/,
      },
      {
        name: "an answer with no question",
        file: questionsFile("      - answer: Not for the class.\n"),
        message: /"topics\.0\.questions\.0\.question" is missing/,
      },
      {
        name: "a featured switch that isn't true or false",
        file: questionsFile(
          oneQuestion("Do I need a license?").concat("\n        featured: yes\n"),
        ),
        message: /"topics\.0\.questions\.0\.featured" must be true or false/,
      },
      {
        name: "a misspelled field",
        file: questionsFile(
          oneQuestion("Do I need a license?").concat("\n        clas: fishing\n"),
        ),
        message:
          /"topics\.0\.questions\.0\.clas" is not a field this file can have/,
      },
      {
        name: "questions that aren't a list",
        file: questionsFile("      Do I need a license?\n"),
        message: /"topics\.0\.questions" must be a list/,
      },
      {
        name: "a topic with no questions",
        file: questionsFile("      []\n"),
        message: /"topics\.0\.questions" needs at least one question/,
      },
      {
        name: "no topics",
        file: validQuestions.replace(/topics:[\s\S]*/, "topics: []\n"),
        message: /"topics" needs at least one topic/,
      },
      {
        name: "a topic with no name",
        file: validQuestions.replace("  - topic: Before you come\n    questions:", "  - questions:"),
        message: /"topics\.0\.topic" is missing/,
      },
      {
        name: "no heading for the home page",
        file: validQuestions.replace(
          "  heading: Common questions",
          "  title: Common questions",
        ),
        message: /"onHome\.heading" is missing/,
      },
    ];

    for (const { name, file, message } of cases) {
      test(name, () => {
        assert.throws(() => withQuestions(file).questions(), {
          name: "ContentError",
          message: new RegExp(`questions\\.yaml: ${message.source}`),
        });
      });
    }
  });

  test("a missing questions file fails, naming it", () => {
    const rest = Object.fromEntries(
      Object.entries(validFiles).filter(([file]) => !file.endsWith("questions.yaml")),
    );

    assert.throws(() => contentWith(rest).questions(), {
      message: /questions\.yaml: this file is missing/,
    });
  });

  test("placeholders in a question or an answer are listed, with the field", () => {
    const content = withQuestions(
      questionsFile(
        '      - question: Do I need a license at [LOCATION 1]?\n        answer: "[ANSWER: LICENSE]"\n',
      ),
    );

    assert.deepEqual(
      content
        .placeholders()
        .filter(({ file }) => file.endsWith("questions.yaml"))
        .map(({ field, placeholder }) => ({ field, placeholder })),
      [
        { field: "topics.0.questions.0.question", placeholder: "[LOCATION 1]" },
        { field: "topics.0.questions.0.answer", placeholder: "[ANSWER: LICENSE]" },
      ],
    );
  });
});
