# Agent validation and repository gates

Guidance for Cursor agents and **implementation plans**. This doc defines **when
agents invoke** repository hooks and scripts and **how to verify approved work**;
hook implementations live under [`.husky/`](../.husky/) and
[`tools/hooks/`](../tools/hooks/). Mandatory rules: [AGENTS.md](../AGENTS.md) **Quality
gate** and **Approved work**.

## Default (normal tasks)

```text
focused behavioral tests → typecheck/lint when TS/JS changed → broader affected checks only if warranted
```

- Use `pnpm --filter <pkg> exec vitest run --bail=0 <paths>`. For `@rpg/api`, choose `--project api:unit` or `--project api:integration` so unit tests do not boot Mongo.
- When TS/JS changes are in scope, run package-scoped typecheck/lint or `pnpm typecheck:affected` / staged-file ESLint paths before requesting a commit checkpoint—not only when convenient.
- `pnpm lint:affected` and `pnpm test:affected:local` remain optional during work when the affected graph warrants broader checks.
- `pnpm test:affected:local` (fail-fast) when the affected graph warrants it during work.
- `pnpm test:affected:collect` is **optional** diagnostic (`.tmp/test-affected-collect.log`).
  It is **not** a mandatory step before push or before `test:affected:gate`.

Do **not** run pre-commit, `pnpm gate:pre-push`, root `pnpm build`, or `pnpm coverage`
unless the user requests a checkpoint below.

Finish by reporting checks run, deferred repository gates, and whether the handoff is
**plan complete**, **checkpoint complete**, or an **incomplete handoff**. Update plan
frontmatter `todos` when a plan applied.

## Checkpoints (user-requested)

| Intent                      | Run                                                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------- |
| Commit / checkpoint         | Pre-commit hook ([`.husky/pre-commit`](../.husky/pre-commit)), then commit-msg commitlint on `git commit` |
| Push / PR / full validation | Pre-commit once, then `pnpm gate:pre-push` once (or `git push`)                                           |

The [hooks](../.husky/) and root [package scripts](../package.json) must stay in sync.
Pre-commit runs lint-staged (Prettier only), regenerates JSON schemas when contracts Zod
inputs change, then `pnpm gate:pre-commit:quality` (staged package ESLint on working-tree
paths plus `pnpm typecheck:affected` when staged files can affect types), then Fallow health
and duplication. A commit checkpoint means that hook sequence—including typecheck/lint when
triggered—actually ran. Pre-push runs `gate:ci:quality`, collect-all affected tests since
`origin/main`, coverage, Fallow coverage health, and build. Run `pnpm test:affected:gate`
separately only to debug the push gate. CI mirrors the push checks with affected scope for
typecheck, lint, and build. The root build excludes the bench. Use `pnpm build:bench` when
its production bundle is needed.

Dirty working trees use `*:affected` with `...[HEAD]` (commit gate). After commit, push and
CI use `...[origin/main]`. See [tools/hooks/README.md](../tools/hooks/README.md) for staged
ESLint semantics.

## Plan execution

Applies whenever explicit user requirements or approved refinements define mandatory scope
and verification—not only `.cursor/plans/*.plan.md` files.

### Scope authority

| Source       | Examples                                                       |
| ------------ | -------------------------------------------------------------- |
| Formal plan  | `.cursor/plans/*.plan.md` body and frontmatter                 |
| Conversation | Accepted task list, verification boundaries, “non-negotiables” |
| Follow-up    | Remediation prompts, PR review fixes, ticket checklists        |

Those requirements override the default focused-validation finish line for scope and
verification. They do **not** authorize hooks without a user checkpoint request.

### Working checklist

Before substantive implementation:

1. List **mandatory** acceptance criteria vs **optional** improvements.
2. Note the **production boundary** per criterion (unit, `api:integration`, HTTP route,
   mounted UI, static grep, etc.).

During execution, maintain a running view (session summary table is enough). Keep
the columns distinct: implementation progress, criterion outcome, and execution
result are not interchangeable.

| Criterion | Impl        | Outcome                                                                             | Executed result                             | Notes |
| --------- | ----------- | ----------------------------------------------------------------------------------- | ------------------------------------------- | ----- |
| …         | done / open | `unmet` / `partial` / `failed` / `unverified` / `blocked` / `verified` / `deferred` | `passed` / `failed` / `errored` / `not run` |       |

**Implementation** and **verification** are independent. A commit or pre-commit
success does not mark verification done. An execution result of `failed`,
`errored`, or `not run` cannot support a `verified` outcome.

Multi-session: leave current recovery state in frontmatter todos, the approved
plan body, and Workflow state so a new session can resume from the plan. Do not
store a copy-paste session prompt or a second progress diary in the plan.

### Completion semantics

| Handoff label           | Meaning                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| Implementation complete | Required changes for the criteria in scope are in the tree                                |
| Verification complete   | Required checks for those criteria succeeded at the stated boundary                       |
| Checkpoint complete     | The **active boundary** gate is met; the rest of the plan may still be open               |
| Plan complete           | The **whole-plan** gate is met                                                            |
| Incomplete handoff      | The active boundary is not met, or the run stops with mandatory criteria still unresolved |

### Status concepts

These vocabularies stay separate. Record criterion outcomes with verification evidence. Use only criterion outcomes in
a `Status` column when the evidence is tabular. Execution result is recorded per command. Assignment
progress is recorded only in a plan `## Workflow state` section when a multi-agent
workflow is in use.

| Concept             | Where it lives        | Values                                                                                                                |
| ------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Criterion outcome   | Verification evidence | `unmet`, `partial`, `failed`, `unverified`, `blocked`, `verified`, `deferred`                                         |
| Execution result    | Per recorded command  | `passed`, `failed`, `errored`, `not run` — with the command, counts, and snapshot tree when one exists                |
| Assignment progress | Workflow state only   | `dispatched`, `returned`, `verifying`, `remediating n/limit`, `exhausted`, `awaiting decision`, `interrupted`, `done` |

**Criterion outcome** is the current state from the latest applicable evidence:

| Outcome      | Meaning                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `unmet`      | Required work is not present and no confirming evidence exists                                  |
| `partial`    | Some of the required behavior or coverage is present; the criterion is not met                  |
| `failed`     | The latest applicable evidence shows the requirement is contradicted or a required check failed |
| `unverified` | Evidence is missing, stale, or cannot be confirmed against the current tree                     |
| `blocked`    | An external constraint or a pending user decision prevents progress                             |
| `verified`   | The latest applicable evidence confirms the requirement at the stated boundary                  |
| `deferred`   | A recorded user approval excludes the criterion from the active gate                            |

### Invalidation and gate rules

- Earlier successful runs stay in the executed-result history. They do not hold the current outcome.
- Stale or unconfirmable evidence sets the outcome to `unverified` until it is reverified. Missing or stale evidence is never `verified`.
- A confirmed failure sets `failed` or `partial` and supersedes an earlier `verified`.
- `exhausted` is assignment progress. It is not an outcome. After exhaustion the outcome stays the latest evidence: `failed`, `partial`, or `unverified`.
- `blocked` names an external constraint or a pending user decision. Exhaustion alone is never `blocked`.
- `deferred` requires a recorded user approval. An agent does not defer mandatory work on its own.
- Advance dependent work only after its prerequisites are currently `verified`
  and the required assignment review is current and accepts those prerequisites.
  An absent, aborted, or stale verdict cannot clear the dependency.

**Gate rule.** Close the active boundary only when every mandatory criterion is
currently `verified` or explicitly excluded by a recorded owner-approved deferral or
waiver, and every applicable independent review is current with no acceptance blocker.
Approval to stop or knowingly leave a defect does not exclude a criterion unless the
owner explicitly changes the gate. Record the prior evidence and scope of the exclusion.
Neither an exclusion nor a review makes a criterion behaviorally verified.

### Independent acceptance

The [PR-review skill](../.cursor/skills/pr-review/SKILL.md) owns method and severity.
The [orchestrate skill](../.cursor/skills/orchestrate/SKILL.md#loop) schedules reviews.
Direct work uses its applicable behavioral boundary without independent dispatch.

- Require assignment review at Standard and Architectural checkpoints involving a shared
  contract, ownership, production adoption, phase gates, or prerequisites for later slices.
  Batch minor edits. Check the approved requirements and production consumers, including
  requirements absent from the diff.
- For Architectural and multi-slice Standard plans, require initiative review after required
  whole-plan behavioral checks. Inspect the full range from the original initiative base,
  cross-phase integration, every mandatory criterion, earlier findings, cleanup, and current
  evidence. One-slice Standard plans always get an assignment review over the whole plan.
  It serves as initiative review only at that full boundary with current behavioral evidence.
- Review findings that defeat approved criteria or architectural constraints block acceptance
  at any severity. Resolve them under the authorized budget. Report merge readiness separately.
  Keep the current review identity and verdict in Workflow state and use the criterion outcomes for behavior.
  A stale, missing, or aborted review cannot close the gate.

### Review finding closeout

The verifier is read-only. It records findings, evidence, and the verification
needed to resolve them. The orchestrator owns disposition and assigns code changes
to an implementer.

Before closing a reviewed boundary, record a disposition for every confirmed
finding in the existing plan, including findings from an `accept with notes`
verdict.

- **Fix and reverify.** Automatically assign confirmed defects within approved scope
  to an implementer under the existing remediation and dispatch limits. Add or reopen
  the relevant todo, run focused verification, and obtain the applicable independent
  review of the changed evidence before calling the finding resolved.
- **Reconcile.** Correct stale plan evidence at closeout and record the current command,
  outcome, and tree. For a superseded finding, record the evidence that supersedes it.
- **Accept or defer.** Record the reason for accepting the risk or the concrete follow-up
  for a finding outside approved scope. Obtain recorded owner approval for any disposition
  that would exclude a mandatory criterion or waive an architectural constraint.

Severity informs priority. Approved scope and impact determine the disposition.
A verdict alone does not supply a disposition. If authorized remediation is exhausted,
apply the stopping rules and record the open finding and its effect on acceptance.

### Production boundary and equivalence

Satisfy verification at the boundary named in the approved scope. A helper or unit test
does not satisfy an integration or mounted requirement unless equivalence is demonstrated:
cite the existing test, quote assertions that establish the same guarantee, and confirm the
same boundary.

Weaker layers, weaker assertions, or deleted/skipped approved tests are not allowed
without user approval to **materially weaken or remove** a guarantee. Fixing an awkward
harness (patterns from passing co-located tests) is expected—not grounds to drop the test.

### Planned vs executed verification

| Phase                         | What to record                                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| **Planned** (authoring)       | Behavior, boundary, failure conditions—authors need not pre-specify file names or `it` titles |
| **Executed** (implementation) | Commands run, paths, results, limitations, baseline vs introduced attribution                 |

Do not score completion by test count or matrix size. Avoid redundant tests, brittle
implementation-detail assertions, test-only production APIs, and permanent evidence
documents unless the user asked for them.

### Continuation and blockers

Priority/risk order is **sequence only**. Continue through approved unblocked mandatory
work unless:

- The user requests a narrower slice or explicit stop.
- A genuine blocker prevents progress on that item.
- Continuing requires a user decision or authorization.
- Execution limits prevent more work.

When blocked on one item, preserve it, try reasonable alternatives, and continue other
unblocked items. Reporting a blocker is not permission to remove approved requirements.

### Structured row and facing extensions

Exercise positive and negative cases at the owning renderer or route. A slot
binding fixture should select the affected row, activate the conflicting field,
and assert the effective path in the diagnostic. For an import restriction, use
the effective ESLint configuration and verify the expected rule. For a new
generated rules block, compare the semantic output from the draft and published
entry points and verify that the applicable surfaces actually render it. See the
[detail anatomy](../apps/dashboard/docs/master-detail-detail-body.md) and
[facing extension guide](../apps/dashboard/docs/facing-guidance-audit.md).

### Final verification

Run explicitly approved suites at their named boundary. The `final` dispatch is
suite-level behavioral confirmation. It cannot substitute for independent acceptance.

## Decision authority

Agents choose sound implementation, naming, placement, reversible recovery, equivalent
verification, and the order of independent work within approved scope, architecture, and
[orchestration budget](../.cursor/skills/orchestrate/SKILL.md#remediation). Use recorded
authorization without asking again.

Escalate material product ambiguity or behavior change, a material revision of an
architectural contract, conflicting requirements, an unsettled consequential trade-off,
scope or risk beyond approval, exhaustion, acceptance of a known regression, or a
weakened guarantee. Orchestrate owns safety pauses. Continue unrelated eligible work.
After exhaustion, request a bounded further attempt, an explicit gate exclusion, or a
change to the product or architecture outcome. Leave the affected work paused pending
authorization. Report the best supported remedy without asking the owner to design it.

## Operator communication

Use this policy in direct and orchestrated work. Open with what someone was trying
to do, what now works, and what still fails. Name the screen or action in words
the operator can recognize. For a mixed result, put the remaining failure next to
the confirmed improvement. Then state the next action and any decision needed.

Include a cause, ownership detail, or test limitation when it changes the reader's
understanding of the result or next step. Explain a technical term in plain words
when the term is needed. Keep scenario IDs, symbols, tree hashes, dispatch counts,
and inconclusive diagnostic logs in the linked evidence or Workflow state unless
the operator asks for them or they affect a decision. Translate a budget limit into
its practical consequence. Name unrelated open work only when it affects the
handoff, and describe it by outcome. A short update can be one paragraph.

For material findings, distinguish confirmed causes from hypotheses and explain
how the findings relate and whether the current approach is still justified.
Before sending, check that a reader without the plan can identify the user action,
the verified result, the remaining problem, and what happens next.

### Stopped handoffs

Before pausing, check the approved plan, repository rules, and prior decisions
for authority to proceed. Resolve routine implementation choices within that
authority and finish independent work that can still proceed.

When work has to stop, put these headings first, even in a short handoff.

- **Why work stopped** names the unfinished work, the specific blocker, and
  what it prevents. State whether it blocks the whole task or only part of it.
- **What unblocks it** gives the exact decision, permission, or missing
  prerequisite and says what can resume once it is resolved. Make each request
  understandable without opening the plan. Put slice labels, branch details,
  and later checkpoints after the immediate request.

Use **Completed** when a brief record of verified work helps the reader. If
several decisions are open, distinguish the ones needed now from later decisions.

### Plain language (ISO 24495-1)

Operator-facing prose follows [ISO 24495-1:2023](https://www.iso.org/standard/78907.html)
plain-language governing principles in addition to the update types below. The
update type sets what to include; plain language sets how to say it.

| Principle          | Application                                                                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Reader and purpose | Open with recognizable action and verified outcome before causes or evidence pointers.                                                                                   |
| Structure          | Prefer one short paragraph for **Routine** updates. Use the required headings for stopped handoffs and add headings to other updates when they help the reader navigate. |
| Sentences          | One idea per sentence; avoid nested parentheses and long qualification chains.                                                                                           |
| Vocabulary         | Plain words for the operator; define a term once when jargon is required.                                                                                                |
| Brevity            | Omit tool narration, repeated conclusions, and context the operator already has.                                                                                         |

Use the full **Escalation** format only when owner authorization is required. Do not
use decision-request scaffolding for progress that needs no decision.

Good routine shape matches the mixed-result example below. Bad shape stacks headings,
re-states the plan objective, and buries the remaining failure after verification
detail the operator did not ask for.

| Update        | What the operator needs                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routine       | What changed, consequence, next step. Include unchanged context only to avoid misunderstanding. Mention a newly required decision.                       |
| Checkpoint    | Boundary, behavior confirmed there, unresolved items, limitations, and deferred gates.                                                                   |
| Investigation | Symptom, supported cause and significance, recommended resolution, and evidence.                                                                         |
| Escalation    | Self-contained decision request using the format below.                                                                                                  |
| Final         | Objective, verified behavior, implementation still awaiting evidence, unresolved work, review verdict, deferred gates, and recommendation as applicable. |

Separate a technically sound recommendation, authorization, behavioral verification,
and independent acceptance. A passing command supports only the scenarios it exercises.

A decision request states the decision, why it needs the owner, what happens without a
decision, and the options and their consequences. Lead with the recommendation
when the evidence clearly favors an option. Give the main reason and the practical
effect in plain words. If the choice depends on an owner preference or missing
evidence, say which preference or fact would change the recommendation. Include
scope, risk, confidence, reversibility, and the value of further investigation
when material. Check previous authorization and say which unrelated work can
continue. End with **Recommended authorization** phrased as a short reply the
owner can send to approve the outcome and scope.

Mixed-result example: “Discard now clears the unsaved warning in the Swarm
monster and Sacred Flame spell forms. In the Fighter class form, it restores the
original name but still leaves the unsaved warning on. The next run will check
why that warning stays on after the name is restored. No decision is needed.”

Exhaustion example: “Discard still leaves Class and Monster marked unsaved. The
authorized attempts are spent. The remaining dirty fields appear to store empty
values differently from absent values. One bounded attempt can test that explanation
without revisiting save timing. The effect on other consumers is unverified. Leaving
the defect open preserves the false unsaved state. A gate exclusion leaves the defect
unresolved and removes the requirement from this checkpoint. Changing the discard rule
would authorize a different comparison of empty and absent values. Stale-media work
can continue.
**Recommended authorization** Approve one further attempt to restore a clean Class
and Monster form on discard without changing successful-save behavior.”

Unverified dispatch example: “Changing only Swarm’s size now saves successfully
in the browser. The save-in-progress checks are still open. In Swarm, Save stayed
disabled before the check could exercise the behavior. In Sacred Flame, the form
still showed unsaved changes. I’ve paused further worker launches because one
earlier launch could not be matched to its model-check record. I’ll reconcile that
launch before dispatching another worker.”

A progress update does not end the run. When an approved task is still eligible
and no stopping rule applies, give any update as commentary and continue. If the
run must stop, state the exact reason, its practical effect, what remains, and
whether the owner needs to act. Keep dispatch IDs and raw logs in the evidence.

## One plan per initiative

An initiative has **one** authoritative execution plan from scoping through
implementation, review remediation, verification, and completion.

- Refinements, PR findings, and plan-integrity gaps **edit that plan** — add or reopen
  frontmatter todos; do not spawn a separate closure, remediation, or integrity plan.
- A second `.cursor/plans/*.plan.md` is allowed only for a **genuinely separate**
  initiative or an **explicit** operator-approved scope split.
- Investigation docs and architecture references inform work; they do not own task progress.
- Editing that plan does not require keeping an execution diary. Update current
  evidence and Workflow state in place. Do not append superseded returns, resume
  prompts, or a new dated verification heading for each re-run.

When superseding a mistaken duplicate plan, mark it **superseded** in `overview`, set
related todos to `completed` with a one-line merge pointer, and keep `isProject: false`.

## Plan progress

**Single source of truth:** frontmatter `todos` (`pending` | `in_progress` | `completed`).
That inventory is what Cursor’s planning UI shows. Agents must keep it aligned with
reality before reporting plan complete.

Supporting sections (not parallel task lists):

| Section                      | Role                                                                   |
| ---------------------------- | ---------------------------------------------------------------------- |
| Body § scope                 | Requirements, decisions, boundaries                                    |
| Refinement / brief crosswalk | Historical mapping — optional                                          |
| § verification evidence      | One current record of commands, test paths, evidence **commit** / tree |
| `## Workflow state`          | Current multi-agent snapshot, slice log, open assignment only          |

Do **not** maintain a separate completion gate matrix, G1–Gn inventory, or second todo
system that can disagree with frontmatter.

When a `.cursor/plans/*.plan.md` applies:

1. Match todo `id` or `content` to the gate advanced this session.
2. Set `completed` only when that todo’s **mandatory** acceptance criteria are
   implemented **and** verified (`AGENTS.md` **Approved work**).
3. Set `in_progress` when implementation or verification remains open, including partial,
   failed, blocked, or unverified mandatory sub-criteria.
4. Hook/push todos stay `pending` until the user requests the checkpoint and it succeeds.
5. Skip plan edits when no plan applied.

**Outcomes vs todos:** use criterion outcomes (`verified`, `deferred`, …) only in
session tables or verification notes when needed — not duplicated as a second completion
checklist. `deferred` requires recorded user approval. Requirements removed by approved
trace (e.g. display-only branch) are **not required**; mark the todo `completed` with that
explanation — do not label them `verified (waived)`.

Record verification against the **git commit** that contains the tested changes when
possible, not only a pre-commit working tree. Replace superseded evidence in that
section. A later re-run updates the current record; it does not add another dated
execution heading.

In-chat TodoWrite is for the current thread only; plan frontmatter is the cross-session
record.

<a id="test-rerun-modes"></a>

## Test failures

Start with explicit paths. For widespread failures or an unclear root cause, optionally
collect affected failures once and cluster before editing:

- Deterministic regression: repeat the same assertion in isolation.
- Cascade: fix a shared import, setup, provider, or lifecycle failure before chasing symptoms.
- Infrastructure: rerun serially to distinguish MongoMemoryServer, cancellation, and timeout
  failures from product bugs.
- Suspected flake: a passing isolated rerun warrants investigation, not a batch fix.

Do not add Vitest retries. Use the following rerun modes.

### Rerun modes

| Mode           | When                                       | Scope                                                          |
| -------------- | ------------------------------------------ | -------------------------------------------------------------- |
| **Diagnostic** | Isolating a shared failure during fix      | Narrowest failing paths; may rerun only failed files after fix |
| **Regression** | After implementation or refactor           | Affected behavior, not diagnosis-only minimization             |
| **Plan final** | Approved scope lists explicit verification | Named suites/commands; diagnostic reruns do not substitute     |

Pre-existing failures: cite concrete baseline evidence (e.g. known failing path on main).
Otherwise label attribution **unresolved**. Never report a `blocked` criterion or a
`not run` / `errored` execution result as `passed` or as a `verified` outcome.

## Writing implementation plans

**Avoid** auto-closing every phase with:

```text
focused tests → test:affected:collect → pre-commit → gate:pre-push
```

**Prefer** the default validation loop per phase, plus explicit **commit** or **push/PR**
milestones when hooks belong in the schedule.

**Authoring checklist:**

- Separate **mandatory** acceptance criteria from **optional** improvements.
- Per mandatory item: observable behavior, production boundary, meaningful failure
  conditions (planned verification—not necessarily pre-known test paths).
- Frontmatter `todos`: cohesive gates; one todo may cover several related criteria — the
  **only** task-progress inventory (see **One plan per initiative**).
- **Continuation rule** for readers: priority orders work; it does not shrink scope.
- Body: product objective, expected behavior, architecture and ownership, phases with
  observable completion, criteria and verification, decisions and risks, then technical
  references. Use the decision request for open choices. Lead todo text with behavior.
  Short plans omit empty sections. Record executed evidence in one current section
  without a second gate inventory or a stored resume prompt.

## Evidence identity

Applies when work is recorded against a git snapshot (multi-agent workflow or any
plan that cites an evidence tree). **HEAD is not identity** for uncommitted work.
The workflow does not auto-commit.

### Snapshot

The orchestrator owns snapshots. The shell sequence (copy the index, stage into
that copy, `git write-tree`, delete the copy) lives with the orchestration
reference. The rules here are the authority for what a snapshot means:

1. Copy the real index (`git rev-parse --git-path index`) to a unique temporary index. Never write the real index.
2. Stage into that copy only (`git add -A` with `GIT_INDEX_FILE` set to the copy).
3. `git write-tree` on the copy. The resulting tree is the identity.
4. Delete the copy on success and on failure (`trap`).

The tree covers committed, staged, dirty, and untracked non-ignored content.
Ignored paths, including `.cursor/` plan files, do not change it.

**Snapshot failure.** A non-zero exit or empty output means the snapshot is
unavailable. Nothing may be recorded as `verified` against it: checkpoint, set
the affected outcomes to `unverified`, and report.

**Historical trees.** Confirm a recorded tree with `git cat-file -e <tree>^{tree}`.
If the object is missing (unreachable trees can be pruned by `git gc`), evidence
tied to it becomes `unverified` and is reverified conservatively. There are no
permanent snapshot refs.

### Scopes

- **Implementation diff scope:** `git diff --name-only <pre-tree> <post-tree>`. Paths already dirty at dispatch are pre-existing and are not attributed to the agent.
- **Verification dependency scope:** declared per criterion, with a confidence note. It is an approximation, not a dependency graph. It includes the changed files, traced production consumers (including newly introduced ones), executed test files, shared contracts and common runtime infrastructure the behavior relies on, and the package and test configuration. When coverage is uncertain, broaden to the owning package directory or invalidate conservatively.
- **Conservative rule:** any change to root or package configuration (`package.json`, `pnpm-lock.yaml`, tsconfig, Vitest config) invalidates evidence for the affected packages.

### Staleness

Compare with `git diff --name-only <evidence-tree> <current-tree> -- <dependency paths>`.
A non-empty result sets the criterion to `unverified`. Sweep after every
implementation, on resume, before final verification, and at every gate.

Snapshot before and after each verification dispatch. If the dependency paths
differ between those trees, discard the result as `unverified`. Final
verification evaluates cross-slice effects regardless of earlier dependency
inventories.

**Uncaptured inputs:** ignored files (`.env*`, generated output, `node_modules`),
external service and database state, and browser state. Evidence that relies on
them says so and depends on a fresh rerun.

### Review identity and continuity

Record the repository/worktree provenance, immutable initiative base, reviewed snapshot,
scope, dependency paths, and verdict. Keep session start and assignment pre-trees
separate. Session or worktree changes never redefine the original initiative range.

Keep a reconstructable record of the approved criteria, refinements, authorizations,
and applicable review standards and architectural contracts. Record a digest of those
inputs and their source paths/revisions alongside the verdict. Select substantive
inputs explicitly. Exclude status fields, counters, timestamps, and copied progress.
A material input change invalidates its affected review or verification evidence even
when the ignored plan changed without changing the git tree.

Compare the applicable identities before and after review and at closeout. An assignment
review can carry across a tree change outside its reliable dependency scope if the
reviewed requirements and standards remain current. If scope is uncertain, broaden or
rerun. Initiative acceptance requires the exact final tree and matching substantive
inputs. A targeted re-review clears a local finding and cannot renew the initiative
verdict by itself.

On resume or transfer, verify the worktree and tree objects, reconcile open assignments
before launching further writes, and sweep staleness. Recover missing objects from
their recorded source where possible. Otherwise recapture and reverify affected
evidence. If the original initiative base cannot be recovered, cumulative review stays
open until its boundary is established. Never substitute a session or assignment base.
Resume from the current plan record. Historical assignment returns are not required
in the plan once the current outcome is recorded.

### Protected-work check

Workflow state may list protected paths with blob hashes, plus a protected diff
set. At every phase or checkpoint boundary, confirm each hash with
`git hash-object` and confirm the snapshot diff from the protected baseline
touches no protected path. `git status` or a dirty-path list is not sufficient.

## Verifying CI failure propagation

The [CI workflow](../.github/workflows/ci.yml) runs affected typecheck and lint,
duplication, and coverage as individual required steps. The repository’s
`analyze` script is advisory.

When changing these steps, parse the workflow and run each step command with its
mapped [package script](../package.json) and a controlled failing child process.
The required commands should preserve the child’s nonzero exit status. The
advisory script should exit successfully even when its analysis child fails.
This probe verifies command propagation without running the full check suite.

## Scenario reference

Read-through aid when changing this guidance—not automated enforcement. Intended agent
response under [AGENTS.md](../AGENTS.md) **Approved work** and sections above:

| Scenario                                | Intended response                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------- |
| Only highest-priority phase done        | **Incomplete handoff**; continue unblocked mandatory items; priority ≠ scope |
| Mounted test replaced by helper-only    | Reject unless equivalence proven at same boundary; else incomplete           |
| Required test fails (harness)           | Fix harness; do not delete requirement or stop solely for awkward setup      |
| Commit succeeds; criteria open          | Report incomplete handoff; todos stay `in_progress`                          |
| Regression suite blocked (infra)        | Report blocked criterion; continue other work; do not claim verify pass      |
| Existing test already covers guarantee  | Cite assertions + boundary; plan complete only if mandatory list satisfied   |
| Abstraction only for tests/metrics      | Do not add; follow [complexity-remediation.md](complexity-remediation.md)    |
| In-budget implementation choice         | Choose and proceed under existing authorization                              |
| Exhaustion with independent work open   | Request a bounded outcome decision; continue eligible work                   |
| Green command contains failed scenarios | Keep failed scenarios unresolved                                             |
| Prior authorization covers a remedy     | Proceed under recorded scope; escalate only a new decision                   |
| Ad hoc small task                       | Default focused validation; no extra artifacts                               |
