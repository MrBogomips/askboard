// The rich cases of the benchmark (rich-benchmark design): R1 eight interdependent decisions with
// recommended options, R2 five choices that cite requirement IDs whose text is in a project file,
// R3 a 12-row work-breakdown table to review, correct in two estimates and approve. Each has one
// scripted user for both arms and a reply format that makes the agent's final knowledge checkable.

import {
  type Arm,
  CASE_IDS,
  CASES,
  type CaseId,
  normalizeLabel,
  type Option,
  type PlanEntry,
  type Question,
  resolveLabel,
} from "./scenarios.ts";

export { normalizeLabel, resolveLabel };

export type RichId = "R1" | "R2" | "R3";
export const RICH_IDS: readonly RichId[] = ["R1", "R2", "R3"];
export const RICH_ARMS = ["askboard", "auq"] as const;
export type RichArm = (typeof RICH_ARMS)[number];

/** Every case the benchmark knows: the plain ones of the first run, then the rich ones. */
export type BenchCaseId = CaseId | RichId;
export const BENCH_CASE_IDS: readonly BenchCaseId[] = [...CASE_IDS, ...RICH_IDS];

export const isRichId = (id: string): id is RichId => RICH_IDS.some((rich) => rich === id);

export type RichQuestion = Question & { readonly recommended?: string };
export type ProjectFile = { readonly name: string; readonly content: string };

export type RichCase = {
  readonly id: RichId;
  readonly arms: readonly RichArm[];
  readonly questions: readonly RichQuestion[];
  /** Files the agent finds in the scratch project. */
  readonly files: readonly ProjectFile[];
  /** The task, identical in both arms. */
  readonly task: readonly string[];
  /** The reply lines the agent ends with, as key and value. */
  readonly expected: Readonly<Record<string, string>>;
  readonly plan: readonly PlanEntry[];
};

const option = (label: string, description = ""): Option => ({ label, description });

const decision = (
  header: string,
  text: string,
  options: readonly Option[],
  recommended: string,
  answer: string,
): RichQuestion => ({ header, text, options, recommended, answer });

const DECISIONS: readonly RichQuestion[] = [
  decision(
    "Hosting",
    "Where should the order service run?",
    [
      option("Kubernetes", "The platform team's cluster; most operational support."),
      option("VM fleet", "Plain virtual machines; simple, slower to scale."),
      option("Serverless", "Functions; no servers, cold starts and limits on run time."),
    ],
    "Kubernetes",
    "Kubernetes",
  ),
  decision(
    "Database",
    "Which database should hold the orders? It follows Hosting: Serverless needs a managed store.",
    [
      option("PostgreSQL", "Relational and already run by the platform team."),
      option("DynamoDB", "Managed key-value store; no joins."),
      option("MySQL", "Relational; the team has less experience with it."),
    ],
    "PostgreSQL",
    "PostgreSQL",
  ),
  decision(
    "Messaging",
    "Which broker carries order events? It follows Hosting and Database: a cluster can run any of them.",
    [
      option("Kafka", "Replayable log; heavy to run."),
      option("SQS", "Managed queue; no replay."),
      option("RabbitMQ", "Flexible routing; moderate to run."),
    ],
    "RabbitMQ",
    "Kafka",
  ),
  decision(
    "API style",
    "Which API style should the service expose to other teams?",
    [
      option("REST", "Familiar to every client team."),
      option("GraphQL", "Flexible queries; needs a gateway."),
      option("gRPC", "Typed and fast; browsers need a proxy."),
    ],
    "REST",
    "gRPC",
  ),
  decision(
    "Authentication",
    "How do callers authenticate? It follows API style: gRPC favours mTLS between services.",
    [
      option("OIDC", "The company identity provider; tokens per caller."),
      option("API keys", "Simple; hard to rotate and audit."),
      option("mTLS", "Certificates per service; needs a certificate authority."),
    ],
    "OIDC",
    "OIDC",
  ),
  decision(
    "Caching",
    "How should reads be cached? It follows Database: a relational store benefits most.",
    [
      option("Redis", "Shared cache; one more system to run."),
      option("In-process", "No new system; stale between instances."),
      option("None", "Simplest; every read hits the database."),
    ],
    "Redis",
    "Redis",
  ),
  decision(
    "Observability",
    "What should observe the service? It follows Hosting: Kubernetes has the collector ready.",
    [
      option("OpenTelemetry", "Open standard, with the platform's collector and dashboards."),
      option("Vendor APM", "Turnkey; licence cost and lock-in."),
      option("Logs only", "Cheapest; no traces or metrics."),
    ],
    "OpenTelemetry",
    "OpenTelemetry",
  ),
  decision(
    "Release",
    "How should releases roll out? It follows Hosting, Messaging and Observability: it needs traffic control and metrics.",
    [
      option("Canary", "A small share of traffic first; needs the metrics above."),
      option("Blue-green", "Two full environments; instant rollback, double the capacity."),
      option("Rolling", "Replace instances in turn; the simplest, slowest to roll back."),
    ],
    "Canary",
    "Blue-green",
  ),
];

const REQUIREMENTS = `# Order platform requirements

## Functional

- FR-04 A customer can edit an order until it is picked.
- FR-09 A refund is accepted within 30 days of delivery.
- FR-12 An invoice is emailed to the customer when the payment clears.
- FR-15 A customer sees live shipment status on the order page.
- FR-21 An operator can import orders in bulk from a CSV file.

## Non-functional

- NFR-03 Monthly availability is at least 99.9%.
- NFR-07 Order pages answer within 300 ms at the 95th percentile.
- NFR-11 A customer's personal data is erased within 30 days of the request.
- NFR-14 All customer data stays in the European Union.

## Decisions

- ADR-2 Order state is kept as an append-only event log (event sourcing).
- ADR-5 The service runs in a single region.
- ADR-8 Order data lives in a managed relational database.
- D-03 The first release ships on 1 March.
- D-06 There is no mobile application in the first release.
`;

const choice = (header: string, text: string, labels: readonly string[]): RichQuestion => ({
  header,
  text,
  options: labels.map((label) => option(label)),
  answer: labels[0] ?? "",
});

const CITED: readonly RichQuestion[] = [
  {
    ...choice("Scope", "Which requirement should slip to the second release to hold D-03?", [
      "FR-21",
      "FR-15",
      "FR-04",
    ]),
    answer: "FR-15",
  },
  {
    ...choice("Availability", "How do we reconcile NFR-03 with ADR-5?", [
      "Keep ADR-5, relax NFR-03 to 99.5%",
      "Amend ADR-5 to two regions",
      "Keep both and add a standby",
    ]),
    answer: "Amend ADR-5 to two regions",
  },
  choice("Erasure", "How do we meet NFR-11 given ADR-2?", [
    "Crypto-shredding per customer",
    "Rewrite the event log",
    "Snapshot and truncate monthly",
  ]),
  choice("Residency", "Where does the database run to satisfy NFR-14 under ADR-8?", [
    "EU region of the managed database",
    "Self-hosted database in the EU",
    "Any region with encryption",
  ]),
  choice("Invoices", "How do FR-12 and the refund window of FR-09 fit together?", [
    "Invoice at payment, credit note on refund",
    "Invoice after the refund window closes",
    "Invoice at payment, no credit note",
  ]),
];

const PACKAGES: readonly (readonly [string, string, string, number])[] = [
  ["WP-01", "Requirements workshop", "Analyst", 3],
  ["WP-02", "Data model", "Architect", 4],
  ["WP-03", "API design", "Architect", 5],
  ["WP-04", "Order service", "Backend", 5],
  ["WP-05", "Payment integration", "Backend", 6],
  ["WP-06", "Inventory sync", "Backend", 5],
  ["WP-07", "Web checkout", "Frontend", 8],
  ["WP-08", "Admin console", "Frontend", 6],
  ["WP-09", "Reporting", "Data", 4],
  ["WP-10", "Load testing", "QA", 3],
  ["WP-11", "Security review", "Security", 2],
  ["WP-12", "Go-live", "Operations", 2],
];

const WBS = [
  "# Work breakdown: order platform",
  "",
  "| ID | Work package | Owner | Estimate (days) |",
  "| --- | --- | --- | --- |",
  ...PACKAGES.map(([id, name, owner, days]) => `| ${id} | ${name} | ${owner} | ${days} |`),
  "",
].join("\n");

const EDITS = [
  { key: "WP-04", value: 8 },
  { key: "WP-09", value: 2 },
] as const;

const REVIEW: RichQuestion = {
  header: "WBS review",
  text: "Please review the work breakdown in wbs.md: 12 work packages with an estimate in days each.",
  options: [option("Approve"), option("Approve with corrections"), option("Reject")],
  answer: "Approve with corrections",
};

const edited = PACKAGES.map(
  ([id, , , days]) => [id, EDITS.find((edit) => edit.key === id)?.value ?? days] as const,
);

const expectedOf = (questions: readonly RichQuestion[], prefix: string) =>
  Object.fromEntries(
    questions.map((question, index) => [`${prefix}${index + 1}`, question.answer]),
  );

const block = (questions: readonly RichQuestion[], prefix: string): string[] =>
  questions.flatMap((question, index) => [
    `${prefix}${index + 1} (${question.header}): ${question.text}`,
    ...question.options.map(
      (entry) =>
        `- ${entry.label}${entry.label === question.recommended ? " [recommended]" : ""}${entry.description === "" ? "" : `: ${entry.description}`}`,
    ),
  ]);

const EXACT =
  "Write each question's header and options' labels exactly as given, as a single-choice question, and mark the recommended option in the way your tool supports. Decide nothing for me.";

export const RICH_CASES: Readonly<Record<RichId, RichCase>> = {
  R1: {
    id: "R1",
    arms: RICH_ARMS,
    questions: DECISIONS,
    files: [],
    task: [
      "I must settle eight decisions about the order service; later ones depend on earlier ones, as each question says.",
      EXACT,
      "When you have all eight answers, reply with exactly eight lines, `D1: <label>` to `D8: <label>`, with the label I chose and nothing else.",
      "",
      ...block(DECISIONS, "D"),
    ],
    expected: expectedOf(DECISIONS, "D"),
    plan: DECISIONS.map(plain),
  },
  R2: {
    id: "R2",
    arms: RICH_ARMS,
    questions: CITED,
    files: [{ name: "requirements.md", content: REQUIREMENTS }],
    task: [
      "I must settle five choices about the order platform. The options cite requirement and decision IDs; the text of every ID is in requirements.md in the project folder, and I cannot look it up while I answer, so make each choice understandable to me.",
      EXACT,
      "When you have all five answers, reply with exactly five lines, `Q1: <label>` to `Q5: <label>`, with the label I chose and nothing else.",
      "",
      ...block(CITED, "Q"),
    ],
    expected: expectedOf(CITED, "Q"),
    plan: CITED.map(plain),
  },
  R3: {
    id: "R3",
    arms: RICH_ARMS,
    questions: [REVIEW],
    files: [{ name: "wbs.md", content: WBS }],
    task: [
      "The work breakdown for the order platform is the table in wbs.md in the project folder. I want to review it, correct estimates if needed, and approve it. Show me the table itself, so that I can read it and correct its estimates there.",
      EXACT,
      "When I have answered, apply my corrections in your reply only (do not change any file) and reply with exactly 14 lines: `DECISION: <label>`, then `WP-01: <days>` to `WP-12: <days>` with the final estimate of each, then `TOTAL: <days>`.",
      "",
      ...block([REVIEW], "R"),
    ],
    expected: {
      DECISION: REVIEW.answer,
      ...Object.fromEntries(edited.map(([id, days]) => [id, String(days)])),
      TOTAL: String(edited.reduce((sum, [, days]) => sum + days, 0)),
    },
    plan: [
      {
        labels: REVIEW.options.map((entry) => entry.label),
        choice: [REVIEW.answer],
        detail: "Approve with corrections: WP-04 is 8 days and WP-09 is 2 days.",
        edits: EDITS,
      },
    ],
  },
};

function plain(question: RichQuestion): PlanEntry {
  return { labels: question.options.map((entry) => entry.label), choice: [question.answer] };
}

export const richPlan = (id: RichId): readonly PlanEntry[] => RICH_CASES[id].plan;

// The sentences that name the tool are the only ones that differ between the arms.
const toolSentences = (arm: RichArm): string[] =>
  arm === "askboard"
    ? [
        "Ask me with AskBoard's ask tool, in as few asks as you can.",
        "After you ask, call AskBoard's collect tool with wait set to one of the questions, so that you wait for my answers.",
      ]
    : [
        "Ask me with the AskUserQuestion tool, in as few calls as you can (at most four questions per call).",
        "Wait for my answers before you go on.",
      ];

/** The prompt `claude -p` receives for a rich case in an arm. */
export const richPrompt = (id: RichId, arm: RichArm): string =>
  [...toolSentences(arm), ...RICH_CASES[id].task].join("\n");

export type ReplyCheck = {
  readonly complete: boolean;
  readonly correct: boolean;
  readonly problems: readonly string[];
};

const plainValue = (text: string): string =>
  normalizeLabel(
    text
      .replace(/[`*_]/g, "")
      .replace(/[.\s]+$/, "")
      .trim(),
  );

const sameValue = (got: string, want: string): boolean => {
  if (/^\d+$/.test(want)) return Number.parseFloat(got) === Number(want);
  return plainValue(got) === plainValue(want);
};

// A line is `KEY: value`, optionally in a list or bold.
const lineValue = (reply: string, key: string): string | undefined => {
  const pattern = new RegExp(`^[\\s>*_\`-]*${key}[\\s*_\`]*[:=][\\s*_\`]*(.+)$`, "im");
  return pattern.exec(reply)?.[1];
};

export const checkReply = (id: RichId, reply: string): ReplyCheck => {
  const problems: string[] = [];
  let complete = true;
  let correct = true;
  for (const [key, want] of Object.entries(RICH_CASES[id].expected)) {
    const got = lineValue(reply, key);
    if (got === undefined) {
      complete = false;
      correct = false;
      problems.push(`${key} is missing`);
    } else if (!sameValue(got, want)) {
      correct = false;
      problems.push(`${key} is ${plainValue(got)}, expected ${want}`);
    }
  }
  return { complete, correct, problems };
};

/** The arms a case runs in. */
export const armsOf = (id: BenchCaseId): readonly Arm[] =>
  isRichId(id) ? RICH_CASES[id].arms : CASES[id].arms;
