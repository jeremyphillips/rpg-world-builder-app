# Directory organization

Cross-cutting principles for how production code is grouped into directories.
Package and app layout membership tables stay in their specialized docs; this
document is the shared decision policy.

Agents and humans use this when placing or moving files. Crowded or ambiguous
trees that need a structured audit →
[directory-organization-audit](../.cursor/skills/directory-organization-audit/SKILL.md).
Verification companions (tests, stories, snapshots) →
[verification-artifacts.md](./verification-artifacts.md).

## Layout SSOTs (by area)

| Area                                       | Canonical layout                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------- |
| Dashboard features                         | [feature-structure.md](../apps/dashboard/docs/feature-structure.md)             |
| Dashboard feature boundaries / conventions | [feature-conventions.md](../apps/dashboard/docs/feature-conventions.md)         |
| Form lib layout                            | [form-lib-conventions.md](../apps/dashboard/docs/form-lib-conventions.md)       |
| `@rpg/contracts` layers                    | [packages/contracts/docs/structure.md](../packages/contracts/docs/structure.md) |
| `@rpg/ui` authoring                        | [packages/ui/README.md](../packages/ui/README.md)                               |
| Catalog content-type wiring                | [content-types.md](./content-types.md)                                          |
| Tests / stories / snapshots                | [verification-artifacts.md](./verification-artifacts.md)                        |

## Core invariant

Organize around **stable ownership and responsibility**, not arbitrary
file-count thresholds or shared implementation mechanisms.

A developer should be able to predict where a new file belongs, where an
existing concern is implemented, and which layer owns it—without searching the
entire feature. Production listings should stay readable without interleaved
verification noise.

Evaluate **production organization** and **verification artifact organization**
independently.

## Decision model

For every proposed folder or move, ask:

1. Does this represent a **stable responsibility**?
2. Can a developer **predict** what belongs here?
3. Does it improve **ownership or discovery**?
4. Does established vocabulary **accurately name** this ownership (or should
   vocabulary evolve)?
5. Will **2–3 adjacent features** make this grouping more useful?
6. Does the move **preserve dependency direction**?
7. Is this **stronger** than leaving the directory as-is?
8. If this creates a new folder, is that folder itself a **useful navigation
   boundary** rather than merely a new bucket?

If several answers are **no**, investigate alternative boundaries. Retain the
existing structure only when it is the strongest defensible option.

Prefer the most coherent defensible target architecture. Minimize
**unnecessary** implementation churn **after** selecting that architecture. Do
not treat move-count or directory-count as the primary quality metric.

### File-count conventions — evidence, not rule

Treat repository conventions (e.g. “3+ related files → subfolder” in
[feature-structure.md](../apps/dashboard/docs/feature-structure.md)) as
**evidence**, not sufficient justification alone.

Require **both** stable responsibility **and** material discoverability or
ownership benefit. Do not mechanically produce folders because three files
share a suffix. Do not create production subdirectories solely to compensate
for verification artifact density.

## Ownership before placement

A filename, directory location, exported symbol name, documentation
description, or importer count is not sufficient evidence of ownership.
Establish what the module **implements** before choosing where it lives.

Distinguish: what the module **owns**, **implements**, **consumes**, who
**consumes** it, and which **architectural boundary** it belongs to.

Anti-assumptions:

- one consumer ≠ domain ownership
- technically generic ≠ correct shared home
- consumed-by-X ≠ owned-by-X
- shared mechanism ≠ same subsystem
- shared prefix ≠ merge candidate

## Move vs extract

| Action      | Meaning                               |
| ----------- | ------------------------------------- |
| **Move**    | Same owner, clearer placement         |
| **Extract** | Responsibility changes owner or layer |

### Ownership correction versus abstraction

Ownership correction does **not** require multiple consumers. A responsibility
may belong to an existing shared or neighboring owner even with one consumer.

Multiple consumers do **not** automatically justify extracting into a broader
shared layer. Apply stricter evidence to **new generic abstractions** than to
correcting placement of existing responsibilities. Defer speculative abstraction
when ownership is clear but reuse is not.

Prefer ownership corrections when semantics warrant them before or while
designing local trees. Sequence changes to avoid moving the same responsibility
twice.

## Depth and flatness

| Problem      | Symptom                                                      | Target                                        |
| ------------ | ------------------------------------------------------------ | --------------------------------------------- |
| **Too flat** | Difficult discovery; mixed responsibilities in one folder    | Shallow grouping around stable responsibility |
| **Too deep** | Single-child chains; folders holding one implementation file | Same — shallow, meaningful groups             |

Investigate meaningful subdivisions when navigation or ownership would improve,
including preventive subdivision of growing subsystems—still reject empty
buckets. Do not optimize for an empty root; genuinely cross-cutting seams may
remain at root only with a defensible ownership rationale.

### Crowding — review triggers

File count is a **review trigger**, never an automatic split rule. Re-evaluate
when any of:

- ~15+ direct **production** implementation files;
- several recognizable filename/prefix families;
- developers likely need search rather than browsing;
- responsibility described only with a broad umbrella term;
- a proposed reorg would dump many files into another flat directory;
- substantially different implementation forms interleaved at root (e.g. React
  presentation vs pure TS policy).

A single shared owner or lifecycle is **not** enough by itself to remain flat.
Remaining flat requires the same evidence burden as a reorganization: explain
why cohesion and naming beat another level of grouping.

### File cohesion — review triggers

File size is a review trigger, not evidence by itself. Re-evaluate when a file
owns multiple architectural concerns, exposes independently named families,
serves unrelated consumers on different portions, or when its name no longer
describes most of what it owns.

Dispositions: **keep cohesive**, **split locally** (same owner), or **extract**
(different owner/layer). Do not split solely for line count.

## Folder vocabulary

Use established repository vocabulary **where accurate**. Grep siblings and
parent shared folders before treating a name as established.

### Vocabulary evolution

Introduce new directory vocabulary when:

- a stable responsibility is not accurately represented by existing terminology;
- existing terminology is overloaded or misleading;
- a new subsystem establishes a meaningful ownership boundary;
- reusing an existing name would obscure its purpose.

Define clear membership and exclusion rules. Do not preserve inadequate
terminology solely for historical consistency.

Treat historical structures, docs, and naming conventions as **evidence**, not
unquestionable authority. Distinguish **mandatory architectural invariants**
from revisable conventions.

### Near-duplicate pairs to avoid

| Pair                                              | Risk                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| `presentation/` / `view/` / `ui/` as folder names | Generic UI buckets — prefer feature/concern names                 |
| `helpers/` / `utils/` / `lib/`                    | Unclear ownership — prefer established `lib/` for feature helpers |

## Related

- Architecture overview → [architecture.md](./architecture.md)
- SSOT prevention hub → [architecture-ssot.md](./architecture-ssot.md)
- Verification companions → [verification-artifacts.md](./verification-artifacts.md)
- Structured directory audits →
  [directory-organization-audit skill](../.cursor/skills/directory-organization-audit/SKILL.md)
