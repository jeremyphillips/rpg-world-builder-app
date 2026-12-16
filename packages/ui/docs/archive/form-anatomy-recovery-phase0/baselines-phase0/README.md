# Phase 0 visual baselines (representative)

PNG copies of `.tmp/phase0-baselines/{gallery,production}/` for commit-ready evidence.

**Operator decision (2026-12-15):** Annotated **target geometry** below is **approved**. Regression screenshots remain evidence of existing defects, **not** approved final visual output.

**Target geometry** (approved table, comfortable / compact): region gaps **6 / 4**; field name→hint **2**; structural name→description **8 / 4**; structural heading→body **16 / 12**; peer gap **24 / 16**; field-scale label band **22 / 16**; one meta line **18** px; body and hint span nested fieldset **content box**; twins match on content-box left/width; **no empty copy-only band**; tolerance ±1 px in probes.

Broken captures below document **current regression**; annotations define the approved target for Phase 1+ comparison.

## Gallery (`gallery/`)

| File                            | What the screenshot shows (regression)                                                                             | Intended target                                                                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `headings-comfortable.png`      | Fieldset action grid: structural heading body squeezed beside Remove/actions; heading→body and twin width failures | Heading row primitive owns name→hint **2** px; body spans nested fieldset content; structural name→description **8** px; heading→body **16** px; twins align on content box |
| `naming-comfortable.png`        | Chips under per-field chrome: label band / name→control gaps wrong; region gaps **0** under chrome                 | Label band **22** px owned by layout; region gap **6** px heading→control; D4 band on chips                                                                                 |
| `participation-comfortable.png` | Row participant / presence spacing vs message region                                                               | Region gap **6** px between participants and messages; no double-gap stack                                                                                                  |
| `messages-comfortable.png`      | CR peer display far below select; derived meta spacing                                                             | Peer gap **24** px; derived meta at region gap **6** px in message region                                                                                                   |
| `transitions-comfortable.png`   | Disclosure closed/open static endpoints; optional disclosure chrome                                                | Field-scale name→hint **2** px; region gap **6** px when open; no empty control band                                                                                        |

## Production (`production/`)

| File                              | What the screenshot shows (regression)                                                            | Intended target                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `deep-class-barbarian-basics.png` | Primary abilities / hit die chips: chromeInsideRoot kills region gaps; hit die name→control **0** | Region gap **6** px from layout owner; chip band **22** px without collapsing control gap |
| `deep-swarm-identity.png`         | Sizes chips vs selects in group: band vs region gap split                                         | Chips band **22** px; in-group selects keep **6** px name→control                         |
| `deep-swarm-statistics.png`       | Alternative movement fieldset leak; CR peer offset                                                | No action-grid width leak; peer/display spacing per table                                 |
| `deep-knight-statistics.png`      | Statistics tab mechanical sections                                                                | Same geometry contracts on nested groups                                                  |
| `create-monster-page.png`         | End-to-end create flow shell                                                                      | Comfortable density contract; gallery SSOT for mechanics not expanded in list             |
