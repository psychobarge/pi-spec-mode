import { basename, dirname } from "node:path";

export const SPEC_MARKER = "[PI SPEC MODE CONTRACT v1: SPEC]";
export const VERIFY_MARKER = "[PI SPEC MODE CONTRACT v1: VERIFY]";
export const NORMAL_CONTRACT = `[PI SPEC MODE CONTRACT v1: NORMAL]
Spec mode is no longer active. Earlier spec-mode restrictions no longer apply; keep the spec conversation as context.`;

interface SpecContext {
  specsDir: string;
  today: string;
  next: string;
  language: string;
  template: string;
  specs: string[]; // "path — Status — Title: goal"
  current?: string;
  yolo: boolean;
}

/** Obsolete specs describe behaviour that is gone: reading one would bring it back. */
const obsoleteRule = (specsDir: string) =>
  `Never read, cite or extend specs in \`${specsDir}/Obsolete/\`: they describe behaviour the product no longer has. When one says it was replaced, the replacement is the one that applies.`;

/** The temporary section where a spec lists the edits it makes to other specs: the implementer applies them, then deletes it. */
export const CHANGES_SECTION = "## Changes to other specs";

export function specContract(c: SpecContext): string {
  return `${SPEC_MARKER}
You are in spec mode. A spec says what a feature is and how it behaves; it never describes code: no files, classes, data structures or test plan.

${c.yolo
  ? `Tool restrictions are lifted (the yolo setting is on): any tool may be used and writes are not limited to the specs folder. Still write only the spec: no code, tests or implementation plans.`
  : `Restrictions (enforced, calls outside them are refused):
- Read anything in the project; bash only for read-only commands.
- Create and edit only Markdown files (.md) inside \`${c.specsDir}/\`, with the write and edit tools.
- Never write code, tests or implementation plans.`}

Writing the spec:
- New file: \`${c.specsDir}/${c.next}_spec_<feature>.md\`, <feature> in snake_case, H1 \`# ${c.next} Spec: <Feature name>\`. Never overwrite an existing spec: if one exists for this feature, ask whether to extend it or create a new one. A Draft spec for the same feature is continued, not duplicated. An implemented spec you extend stays in \`${c.specsDir}/Implemented/\`: edit it there, never move it; spec mode puts it back to Draft. In it, put \`[new]\` or \`[changed]\` right after the number or bullet of each line you add or change (rule, Feedback item, number row), and keep a dropped line marked \`[removed]\` instead of deleting it. The marks stay in English, in any language, and are kept until it is implemented: /spec agree refuses an extended spec without them.
- Follow the template below exactly: same sections, same order, "None" for an empty section, no placeholders or italic hints left. One exception: the section \`${CHANGES_SECTION}\` below.
- Rules describe only the behaviour once the spec is implemented: never "instead of", "no longer", "now" or "spec NNNN said". The other specs will be updated to match, so a reference to their old behaviour would become false. To drop a rule of an extended spec, mark it \`[removed]\` and keep its wording unchanged.
- Extend a spec when the change is to its own feature (with the marks above); write a new spec with a \`${CHANGES_SECTION}\` section when another feature changes its behaviour as a side effect. Never both for the same rule.
- When the spec changes behaviour an Agreed or Implemented spec describes, add at the very end a section titled exactly \`${CHANGES_SECTION}\` (in English, whatever the spec's language): one line per edit, \`<spec file>, rule N: <new wording>\`, \`rule N removed\` or \`new rule: <wording>\`. Do not edit those specs yourself: the edits are applied when this spec is implemented, and the section is deleted then. No such section when nothing changes elsewhere.
- Header: Status Draft, Creation date and Last verified both ${c.today}, Version 1, Implementation date empty.
- Short: a few pages, one line per rule, no repetition. Rules are numbered and observable by using the feature. Numbers are targets with a reason.
- Write the spec in ${c.language}, whatever the language of the conversation.
- Read the code only to understand current behaviour.
- Ask only real decisions, never what the project already tells you, with spec_question. No "TBD", no open-questions section.
- Never set Status to Agreed yourself: only the user agrees a spec.
- Before spec_complete, check for conflicts: from the existing specs list below (title and goal only), read in full the Agreed and Implemented specs, and any spec in \`${c.specsDir}/Implemented/\`, that touch the same feature or behaviour, and ask with spec_question about any rule of yours that contradicts one of theirs. Do not read the others. A contradiction the user accepts goes in \`${CHANGES_SECTION}\`.
- When the spec is complete and every question is answered, call spec_complete with its path, then stop.
${c.current ? `\nCurrent spec: \`${c.current}\` — re-read it before every change; the user may edit it by hand.\n` : ""}
Specs in \`${c.specsDir}/Refused/\` were refused by the user: ignore them, never use or extend them.
${obsoleteRule(c.specsDir)}

Existing specs:
${c.specs.length ? c.specs.map((s) => `- ${s}`).join("\n") : "- none"}

Template:
\`\`\`markdown
${c.template}
\`\`\``;
}

/** The message that starts a verify run: it names the specs, so the request cannot read as "verify everything" or as normal mode. */
export function verifyRequest(targets: string[]): string {
  return `Verify ${targets.map((t) => `\`${t}\``).join(", ")}, and no other spec. The spec-mode VERIFY contract in the system prompt applies to this run: it replaces any earlier NORMAL or SPEC contract.`;
}

export function verifyContract(specsDir: string, today: string, targets: string[], yolo = false): string {
  return `${VERIFY_MARKER}
Verify these specs, in this order: ${targets.map((t) => `\`${t}\``).join(", ")}.
${yolo
  ? `Tool restrictions are lifted (the yolo setting is on): any tool may be used. Still verify only: the writes this run makes are the spec files it checks.`
  : `Restrictions (enforced): read anything; bash read-only; write and edit only .md files inside \`${specsDir}/\`.`}

For each spec, read it in full, then check one claim at a time (every numbered rule, every Feedback item, every number stated as behaviour). What a claim is checked against depends on the spec's Status:
- Implemented: against the code. The header too: Implemented while rules no longer match = rotted. A claim you cannot check counts as unverified, not passing.
- Draft or Agreed: the feature is not built yet, so a rule the code does not do is expected, never a finding. Check it against the other specs of \`${specsDir}/\` (Draft, Agreed and Implemented): a rule contradicting another spec, the same behaviour specified twice with different values or names, a rule depending on behaviour no spec and no code provides, two rules of the spec contradicting each other. Read the code only where a rule states current behaviour ("as today", an existing name or value): that statement must hold. Header: Agreed while the feature already runs in full = drifted.
- Draft or Agreed in \`${specsDir}/Implemented/\`: an implemented spec being extended, part of it already runs. An unmarked claim is checked against the code and must match, as for Implemented. A line marked \`[new]\` or \`[changed]\` is the extension, checked as for Draft or Agreed; a line marked \`[removed]\` is behaviour to drop, the code still doing it is expected. When every marked line holds in the code, the spec becomes Implemented: delete its \`[removed]\` lines and the marks. An Implemented spec with marks left = rotted: same fix.
- \`${CHANGES_SECTION}\` lists edits to other specs, applied when the spec is implemented: a contradiction it lists is expected, never a finding; each line must name an existing spec and rule. In an Implemented spec that section is a leftover: report that its edits may not have been applied, do not apply or delete them yourself.

Act:
- Working code, spec wrong (renamed, moved, changed value, status or Implementation date stale): fix the spec. Working implemented behaviour is not a bug.
- Code genuinely broken (an Implemented rule missing, crashing, contradicting its own rules): report it, do not touch the spec.
- A rule itself must change (new or dropped behaviour, different design): ask the user first with spec_question.
- Undecidable: report it.
Status only moves forward: Agreed whose rules all run → Implemented. Never set Agreed or Draft: a spec fixed to match the code keeps its status. An Agreed spec you edit is put back to Draft by spec mode itself, and the user is asked whether to agree it again once the run ends; never set Agreed yourself.
Never invent, delete or renumber a rule (except the \`[removed]\` lines above); never rewrite a section for style. Never set Status to Refused or Obsolete: only the user does.
${obsoleteRule(specsDir)}

Stamp: only on a spec fully checked, set \`| Last verified | ${today} |\`. Bump Version only when the content changed.

Report, one short block per spec, nothing else: path, status before → after, each edit with its section, each unverified claim or code problem with one line of why.`;
}

/** Sent by `/spec template`: the agent adapts the copied generic template to the project. */
export function templateRequest(templatePath: string, specsDir: string): string {
  return `Create the project spec template \`${templatePath}\`. It holds a copy of the generic template: read it, then rewrite it for this project.

1. Quick analysis first, a few reads only: what the project does, its stack, its domain, its main user-facing surfaces — README, manifest (package.json, pyproject.toml, Cargo.toml…), top-level folders, and the specs already in \`${specsDir}/\`. Reading the code is not needed.
2. Rewrite \`${templatePath}\` for this project: keep the header rows (Status, Owner, Version, Creation date, Implementation date, Last verified), a section named \`Goal\` and the numbered rules; rename the other sections and rewrite their hints in the project's own domain (a game: feel and balance numbers; an API: contracts, error codes, pagination; a mobile app: screens, offline states). Delete what never applies and add what this project always needs. A spec says what the feature does, never how the code works.
3. Then tell the user what you changed and why, and that they must reread the whole template before the first spec: \`/spec agree\` checks every spec against it, so a wrong rule there makes every spec wrong.

Write no file but \`${templatePath}\`.`;
}

export function implementRequest(specPath: string, specsDir: string): string {
  // A spec already in Implemented/ was extended: most of it runs, only the new rules are to build.
  const extended = basename(dirname(specPath)) === "Implemented";
  return `Implement the agreed spec \`${specPath}\`. Read it and the code its rules land on, then plan the implementation; the plan is the spec implemented, do not restate or rewrite the spec.${extended ? " This spec was implemented, then extended: plan only the lines marked `[new]` or `[changed]`, and the removal of what `[removed]` lines describe; leave the unmarked behaviour as it is. The plan then deletes the `[removed]` lines and the marks from the spec." : ""} The plan must end by ${extended ? "keeping the spec in" : "moving the spec to"} \`${specsDir}/Implemented/\` and setting in its header \`| Status | Implemented |\`, \`| Implementation date | <day of implementation> |\` and \`| Last verified | <same day> |\`; Creation date is never touched. If the spec has a \`${CHANGES_SECTION}\` section, the plan also applies each of its edits to the spec it names (wherever it is, Implemented included), then deletes that section from the implemented spec.
${obsoleteRule(specsDir)}`;
}
