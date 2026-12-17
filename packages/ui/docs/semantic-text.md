# Semantic text

`SemanticText` renders **inline** status copy — table cells, picker metadata, import preview
values. It always renders a `<span>`.

For bordered pill surfaces use [`Badge`](./pill-badge-chip.md). For full alert/callout panels use
`Alert` or group `chrome: { variant: 'callout' }`.

## Tone

`neutral | info | success | warning | destructive` — same enum as `Badge` and `Chip` tones.

| Tone          | Typical use                                 |
| ------------- | ------------------------------------------- |
| `neutral`     | Secondary metadata, unset placeholders      |
| `info`        | Informational / neutral-positive context    |
| `success`     | Confirmed, proficient, complete             |
| `warning`     | Caution, missing proficiency, review needed |
| `destructive` | Error, blocking, cannot afford              |

## Emphasis

`low | medium | high` — font weight only. `info` + `low` uses `--semantic-info-muted`.

`SemanticText` does not own font size, line height, or `--icon-inline`. Pair it with a
typography owner — `Text` (`caption`, `supporting`, `micro`, …) or a parent with
`text-style-*`. Example: `Text as="span" variant="micro"` for PreviewRail section status.
Do not add size props or utility overrides on `SemanticText` for scale; fix the owner.
See [typography.md](./typography.md#role-versus-tone).

```tsx
import { SemanticText } from '@rpg/ui'

<SemanticText tone="info" emphasis="low">Standard gear</SemanticText>
<SemanticText tone="warning" emphasis="medium" icon={<TriangleAlert aria-hidden />}>
  Not proficient
</SemanticText>
<Text as="span" variant="supporting">
  <SemanticText tone="success">Updated</SemanticText>
</Text>
```

## Tokens

Inline hues: `--semantic-info`, `--semantic-success`, … mapped in Layer 2 from palette sources.
Status **fills** for alerts use `--info-subtle`, etc. — see [design-tokens.md](./design-tokens.md#status-namespaces).

Source: [`semantic-text.css`](../src/components/typography/semantic-text/semantic-text.css) and [`semantic-text.variants.ts`](../src/components/typography/semantic-text/semantic-text.variants.ts). ClassReference covers tone, emphasis, size, and the icon slot.
