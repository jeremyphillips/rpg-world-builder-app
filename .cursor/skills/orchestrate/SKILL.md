---
name: orchestrate
description: >-
  Run the multi-agent development workflow. The primary chat classifies the
  work, snapshots the tree, and delegates to the implementer and verifier.
  Direct, localized edits do not use this skill.
disable-model-invocation: true
---

# Orchestrate

The primary chat is the orchestrator. It owns requirements, classification,
slice selection, snapshots, checkpoints, plan edits, counters, model checks,
escalation, and reporting. Workers do not edit plan status.

Status, invalidation, gates, and evidence rules:
[docs/agent-validation.md](../../../docs/agent-validation.md). Review method:
[.cursor/skills/pr-review/SKILL.md](../pr-review/SKILL.md). Templates and
commands: [reference.md](reference.md).

In Standard and Architectural work the orchestrator does not do substantial
implementation.

## Operator communication

Synthesize worker evidence into one project-level account using
[Operator communication](../../../docs/agent-validation.md#operator-communication)
and [Plain language (ISO 24495-1)](../../../docs/agent-validation.md#plain-language-iso-24495-1).
Report the behavior, relationship between findings, and current verification and
acceptance. Record current assignment outcomes in Workflow state and prune
superseded returns. On escalation, request an outcome using
[Decision authority](../../../docs/agent-validation.md#decision-authority).

## Classification

- **Direct.** Localized, no shared contract or package change, low risk. Do not load this skill and do not delegate.
- **Standard.** A bounded behavior change with regression risk. Put criterion IDs in a plan, then run the loop. Final verification applies when there are two or more slices.
- **Architectural, new.** Investigate, assess where needed, synthesize the plan, review the plan in a fresh context (at most two rounds), resolve material findings or escalate them, get user approval, then execute. Final verification is mandatory.
- **Existing approved plan.** Do not re-plan. Reconcile **frontmatter todos** against the current snapshot, then execute. Review or integrity fixes **reopen or add todos on that plan** — do not create a sibling closure plan. Assess and escalate only when a material discovery invalidates the approved direction. Do not reinterpret criteria.

## Loop

1. Read the approved boundary and Workflow state. Preserve the initiative base,
   reconcile any open assignment, and sweep [evidence identity](../../../docs/agent-validation.md#evidence-identity).
2. Choose the cheapest valid next action and reserve capacity for its verification,
   required review, and closeout. Persist the active assignment and dispatch counter
   before every launch. If the checkpoint cannot be read back, do not launch.
3. After implementation, schedule scoped verifier `verify`. Run its named commands
   and record actual behavioral evidence. At a meaningful assignment checkpoint,
   dispatch independent verifier `review` in assignment mode. Gate dependent work
   under [Independent acceptance](../../../docs/agent-validation.md#independent-acceptance).
4. Group findings by root cause and shared guarantee. Apply
   [Review finding closeout](../../../docs/agent-validation.md#review-finding-closeout)
   after every review, including `accept with notes`. Keep the verifier read-only.
   Add or reopen todos and automatically dispatch an implementer for confirmed
   in-scope defects under existing limits. Run focused verification and independently
   re-review the changed guarantee and adjacent consumers. Group local fixes for
   re-review where scopes are reliable. Use cumulative review for cross-phase or
   shared-contract findings.
5. At candidate closeout, run required suite-level `final` checks. For Architectural
   and multi-slice Standard plans dispatch fresh `review` in initiative mode over
   the full range. For one-slice Standard, schedule a whole-plan assignment review
   after its required behavioral checks and use it for initiative acceptance.
6. Record the review verdict and the identity it covers. Recheck the tree, requirements,
   standards and behavioral evidence before closing the active gate. Record a
   disposition for every confirmed finding in the existing plan and reconcile stale
   plan evidence with the current command, outcome, and tree. Keep the current
   finding disposition; do not retain closed finding narratives. If remediation changes
   the reviewed final tree, repeat initiative acceptance on the new candidate.
   Update the plan todos from evidence.
7. After a slice is verified and recorded, return to step 2 for the next eligible
   approved slice in the same run. A local decision or exhausted deficiency pauses
   only the affected work. Continue independent authorized work.

Choose the action from evidence already in the plan. There is no investigate step before every slice.

- **Implement** when a known implementation gap exists.
- **Verify** when the requirement may already be satisfied.
- **Reverify** when the evidence is stale.
- **Investigate** when behavior or ownership is uncertain, or remediation is exhausted.
- **Assess** when authorities contradict each other or the same failure has repeated for an architectural reason.

The orchestrator runs commands the read-only verifier names and returns the raw output, including who executed them. The same command on the same tree is not run again only to satisfy the procedure.

At the dispatch limit, or when the next honest action does not fit in the remaining dispatches, persist the recoverable minimal checkpoint, report the next action, and stop. Do not dispatch final verification without budget. Do not skip verification, shrink a criterion, or start work that cannot be verified inside the budget.

Keep one active stopping boundary in Workflow state. Update it in place and move
superseded boundaries to the slice log. Recover the boundary from current user
authorization and the approved plan if historical entries conflict. If the conflict
cannot be resolved, pause the affected scope and continue independent authorized work.

A completed slice or uncommitted checkpoint is progress. Continue eligible approved
work without asking whether to commit or start the next slice. Stop the run only
when the authorized boundary is reached, a run-wide safety or execution limit applies,
or no eligible approved work remains.

Before ending the turn, identify the specific rule that requires the run to stop.
If no rule applies and approved work is eligible, send any progress update as
commentary and take the next action in the same turn.

If work remains when you stop, say why in plain language. Name the specific limit,
scope boundary, blocker, or owner decision and explain why it prevents continuation.
Say what is still open and what would allow work to resume. State whether the owner
needs to act. A dispatch count or a list of next steps alone does not explain a stop.

## Dispatch accounting

Every launch consumes one dispatch, including interrupted, failed, unsuccessful, and verifier launches. Persist the counter before launch. Do not refund a dispatch.

Default limit per run: **12** dispatches. Only recorded user authorization can
increase a plan's allowance. Before starting a slice, account for its implementation,
verification, and assignment review. If closing in this run, reserve required final
verification and initiative review plus a credible remediation, verification, and
re-review cycle. When that path will not fit, use a recoverable checkpoint and resume
with the same initiative base and counters for each deficiency. Keep one dispatch
counter per run. Additional fresh review needs a changed guarantee, expanded
architectural scope, stale or compromised evidence, or a specifically authorized
risk question. Do not repeat a verdict request on unchanged evidence.

## Remediation

Count attempts per criterion. Start a new counter only when the verifier classifies a deficiency as unrelated to every prior one and the orchestrator records why. When unsure, it is the same deficiency. Counters survive rewording, reassignment, new finding IDs, assessment, and context resets. Only a recorded user decision resets them.

Normal limit: 2.

- An interrupted initial implementation may be re-dispatched once without consuming a remediation attempt.
- An interrupted remediation consumes its attempt.
- A second interruption of the same assignment pauses it and is reported.

Exhaustion triggers: the limit is reached; the same deficiency is unchanged across two verifications; or another conditional, adapter, wrapper, or fallback was added for the same deficiency.

At a trigger, dispatch verifier `investigate` for root cause. One extra attempt
is allowed only when investigation names a materially different, evidence-backed
approach. Otherwise dispatch `assess` if needed to establish a recommendation.
Assessment never grants attempts. When no authorized attempt remains, record
`exhausted` and request an outcome under Decision authority. Mark `blocked` only
while a genuine decision or external constraint prevents progress.

Then checkpoint, set the outcome from the latest evidence, report, and continue independent eligible work. Verification and review failures for the same deficiency use those same counters.

## Checkpoints and recovery

Workflow state in the plan is the only workflow record, and it holds current operational facts only. Record repository/worktree provenance, immutable initiative base, and session start tree separately from dispatch pre-trees. Templates and retention rules are in [reference.md](reference.md). Record criterion outcomes with their verification evidence. Frontmatter todos are the only task-progress inventory. The slice log is one line per completed slice. Keep one current verification-evidence section in the plan body and update it in place. Do not store session handoff prompts, worktree essays, or dated evidence diaries in the plan. `/orchestrate resume <plan>` reads frontmatter, the approved body, and current Workflow state. If the owner asks for a copy-paste resume prompt, write it in chat only.

Write the **minimal active assignment** in `## Workflow state` before launch, and clear it when the outcome is recorded:

- full dispatch id
- agent and kind
- criterion ids
- pre-tree
- attempt `n/limit`
- model observation (`pending` until the hook line for that full id is checked)

These fields are not stored in the checkpoint; use authoritative sources on recovery:

| Removed field | Authoritative source |
| --- | --- |
| `subagent_id` | Hook line selected by the full dispatch id, once that observation exists |
| Pre-existing dirty paths | Diff from the pre-tree to the current tree. The pre-tree is the baseline. Recovery preserves it and does not revert. |
| Expected return | The plan text for the checkpoint’s criterion ids |
| Start time | Timestamp on that hook line |
| Assignment-progress status | The active-assignment block is present, or it is `none` |

After return, record the model observation, post-tree, and diff scope in the current assignment or outcome fields. Do not append the worker handoff summary. After verification, record outcomes, clear the active assignment, and drop superseded return narratives. Before resume and after slice closeout, prune Workflow state to the current snapshot.

**Dispatch correlation.** The worker prompt begins with `Dispatch: <full id>`. The checkpoint, the model-check argument, and the hook `dispatchId` are that same full string. Correlation uses the **full id only**; the six-character suffix is not a correlation key. Details: [reference.md](reference.md) § Dispatch ID.

Recovery of an open assignment:

1. Reconcile the model observation for its full dispatch id before any further delegation.
2. Identify the worker from the hook line for that full id. Establish termination with the native resume refusal for that `subagent_id`. Absence of source changes is not evidence. If the hook line has no `subagent_id`, termination is unconfirmed: pause for the operator (existing rule; do not store `subagent_id` before launch). If termination cannot be established, require user confirmation before any write dispatch. Never run two implementers in the shared checkout.
3. Snapshot, diff against the pre-tree, and dispatch verifier `investigate` for any changes. Inspect assignment changes as the diff from the pre-tree. Preserve partial implementation. Do not revert it. Changes outside the expected scope go to the user before they are attributed.
4. Resume implementation, verification, or remediation. Re-dispatch an interrupted verifier. Do not redo completed evidence that is not stale.

## Model policy

Composer everywhere. Subagents are pinned to `composer-2.5`. Premium use needs an explicit user authorization, recorded per dispatch in Workflow state and passed as the Task `model`. This file is the only place that authorization policy is stated.

Validate the full dispatch ID before launch. Run the
[model check](reference.md#model-check) immediately after every return, before
using the worker's result or launching another worker. If the ID is malformed,
the check fails, or the observation is missing or ambiguous, persist the
checkpoint and suspend all further delegation immediately. Reconcile that exact
dispatch under the model policy before resuming. A passing check for a different
dispatch does not clear the suspension.

The `subagentStart` hook (`.cursor/hooks.json` → `tools/hooks/cursor-subagent-start-log.mjs`) only observes. It always allows the launch.

## Human approval

Use [Decision authority](../../../docs/agent-validation.md#decision-authority)
for scope, product, architectural and outcome decisions. Pause affected work for
premium use, destructive operations, unauthorized or unverified model observation,
unconfirmable worker termination, out-of-scope changes found during recovery,
protected-work hash mismatches, and the authorized stopping boundary. Apply
whole-run safety suspensions wherever those rules require them.

Git hooks run only at a commit or push the user requests. There is no auto-commit, push, or merge. The Cursor `subagentStart` hook is not a Git hook.

## Enforcement

- **Native:** `readonly`, the frontmatter model pin (subject to fallback), one nesting level, the Task refusal to resume a running agent, and account spend limits.
- **Observable:** hook-reported model and IDs, snapshot trees, blob hashes, timestamps. Task cards and the usage dashboard are visible only to the user.
- **Instruction-only:** classification, gates, invalidation, remediation and dispatch limits, stopping outcomes, premium authorization, suspension on a bad observation, the protected-path rule, and no auto-commit.

## Native limitations

Recorded 2026-11-27 after Phase 2 probes. Unproven items stay limitations below. **Enforcement classes:** snapshot trees, hook log lines, blob hashes, and Task resume refusal for a still-running worker are **observable**. Custom-agent `readonly` runs in Ask mode (blocks Shell and Write). Model pins are **native** subject to fallback. Classification, gates, suspension policy, protected paths, and no auto-commit stay **instruction-only**.

| Probe | Result | Fallback |
| ----- | ------ | -------- |
| 1 Readonly verifier | Custom `verifier` launches with `subagent_model` `composer-2.5`. Dispatch runs in **Ask mode**: Read works; Shell (including Vitest) and Write are refused with the same message. Native `readonly: true` is not separately observable from Ask mode. | Orchestrator runs verifier-named Vitest commands and passes raw output. Do not drop `readonly` without user approval. Do not use `explore` as verifier — it can write. |
| 2 Instruction reads | `AGENTS.md` is often pre-injected via workspace rules. `agent-validation.md`, `pr-review`, and `reference.md` were read fresh on custom-agent dispatches. Read required sections by path when their current text is not already present. Review dispatches explicitly read the PR-review skill by path. | Record inheritance for information only. |
| 3 Snapshot | Identical trees on repeat (`8a9a08ba870cfe5a45db0fff4fa91dbdab67a170` after Phase 2 commit). Dirty/untracked non-ignored files change the tree; `.cursor/plans` edits do not. Real index unchanged. Temp index removed on success and on forced failure. Fabricated tree fails `git cat-file -e`. | Snapshot unavailable → outcomes `unverified`, checkpoint. |
| 4 Hook integration | One JSONL line per Task launch when the hook fires. When the hook `task` field includes `Dispatch: wf-…`, `dispatchId` correlates one-to-one. Some custom-agent launches log `dispatchId: null` (hook `task` omitted the dispatch line); treat that as a failed model observation and checkpoint. `subagent_model` is `composer-2.5` when the parent passes `model: composer-2.5`. Completed-agent resume appends a **new** line. | Resume only with a new dispatch ID and a correlated hook line. If `dispatchId` is null, suspend until the payload is understood or the user authorizes proceeding without hook correlation. |
| 5 Synthetic unauthorized | Controlled log: wrong model, duplicate lines, or zero lines → model check `ok: false` → checkpoint and suspend delegation (demonstrated in orchestrator session). | No live non-default model without user authorization. Real pin **fallback** detection is **not proven**. |
| 6 Worker termination | **Resume while running:** Task refuses with “Sub-agent is currently running” (native). **Interrupt:** `interrupt: true` on resume stopped a background implementer shell loop within ~2s; log growth ceased. Foreground **Stop** in the parent UI was not exercised in this probe. | If termination is unconfirmed after foreground Stop, require user confirmation before a write dispatch on an open assignment. |
| 7 Task card | Hook logs `composer-2.5` for pinned dispatches. The agent cannot read the UI card; the user re-checked during probe `wf-probe-20261127T170050Z-card01` and did not see an explicit Composer label. | **Accepted limitation:** hook-reported model is the orchestration signal. Billing identity and UI card labels are unproven. The operator is not asked to confirm the card each session. Suspend only on a failed hook model observation or explicit user-reported mismatch. |

Hook unit tests: `pnpm exec vitest run --config tools/hooks/vitest.config.ts tools/hooks/cursor-subagent-start-log.test.mjs` (7 passed).

Detection happens after launch, so consumption that already occurred cannot be prevented. `subagent_model` is the hook-reported model. Pins can fall back, and the parent can name another model.
