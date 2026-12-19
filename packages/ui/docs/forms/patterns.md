# Form patterns

Composable layouts and chrome beyond a plain `<Form>` fields list.

## Form and TabbedForm header rhythm

`FormShellFieldStack` always stacks the hoisted `header` with the field body or tab
panels in one `FormRhythmStack`. Plain `<Form>` and `<TabbedForm>` share that gap
contract so notices, identity chrome, and body content do not fork by shell kind.

## TabbedForm

Settings-style multi-tab form; single Save validates merged schema. All panels stay mounted.

After the first failed submit: tab triggers show error counts, Save switches to the first invalid
tab and focuses its control, and the sticky footer shows a summary with **Review {tab}** links.
Inactive panels suppress per-field error text until their tab is active.

**Sticky chrome** (default `stickyChrome={true}`): section control `sticky top-0` in the field
column; `FormActionsBar` docks below a bounded scroll body
(`formStickyScrollShellWithDockedFooterClasses` + `FormStickyScrollBody`) so save actions
stay at the bottom of the viewport on long page forms. The docked-footer shell composition
publishes `--rpg-content-bottom-inset` (standard docked actions bar footprint via
`--rpg-form-docked-actions-bar-block-size`) and `--rpg-form-docked-scroll-top-chrome-inset`
(viewport scroll padding + identity header + sticky tabs). It does not publish
`--rpg-content-top-inset`. The master-detail list resolves that viewport total from the
app, page-heading, and form-chrome contributions. The lengths are reserved chrome, not
remaining content height. `--rpg-content-bottom-inset` is
for the **dvh fallback only**; slight under-fill is preferable to overlap with the docked
footer. Master-detail list rails offset sticky `top` with
`var(--rpg-form-sticky-tabs-block-size)` and cap via one resolved
`--master-detail-shell-max-block-size`. The scroll body is also a size container
(`form-scroll-body-container` on the clip slot only, `boundedScroll` on `FormStickyScrollBody`) so
descendants can cap against the definite flex column above the footer; the inner scroller owns
`overflow-y-auto`. Plain `<Form stickyFooter documentScroll>` and `<TabbedForm documentScroll>`
on document-scroll routes omit the docked column and inner scroller so fields keep their natural
height; the actions bar uses sticky placement during ancestor scroll. Pass `stickyChrome={false}`
for flat layout. Dashboard preview catalog routes (`scrollMode: 'viewport'`) mount
`ContentFormPageShell` with `ViewportWorkspace` + width shell (`spacing="none"`) so the page fills
the app main column without document scroll; TabbedForm owns the bounded scroll body and docked
footer (flush to the viewport bottom). Non-preview catalog routes and settings-style pages use
`scrollMode: 'document'` (`PageShell` + `documentScroll`). `scrollBodyClassName` is inset-only —
it never selects scroll ownership; pass explicit `boundedScroll` or use the docked-footer shell path.
Top inset scrolls away via `scrollBodyClassName` (typically `pt-8` from `FormViewportScrollTopInset`)
as the first child inside the scroll region — not as padding on the scroll container — so sticky
tabs can reach `top-0`. Preview-rail aside insets live on `ui-tabbed-form__aside` in
`form-chrome.css` (`padding-top` from `xl`, `padding-bottom` on `xl` so preview content clears
the docked form footer; the form-column footer itself stays flush). Plain `<Form>` with docked
sticky footer uses `resolveFormShellLayoutMode` → `docked`; `FormShellChildren` passes
`boundedScroll` on `FormStickyScrollBody` for that mode only.
Inner scroll regions compose [`boundedScrollRegionClasses`](../bounded-scroll-region.md) for
reserved scrollbar gutters. Overlay pattern: use `externalFooter` with
`FormShellFooterScope` / `FormShellFooterSlot` instead of sticky bar inside scroll content.
Overlay owners render shell chrome (`Modal.Footer`, `Sheet.Footer`, `DrawerShell.Footer`) and
place `<FormShellFooterSlot />` inside for semantic footer content. Use `FormShellSubmitButton`
for submit actions rendered outside the `<form>` element.

Presets: `ui-form-sticky-tabs--transparent`, `ui-form-actions-bar--transparent`.

### Docked shell (`ui-form-docked-shell`)

One CSS contract; `formStickyScrollShellWithDockedFooterClasses` mounts it at three owners:

1. `TabbedForm` form column (`ui-form-docked-shell` on the column wrapper, or mixed with `ui-tabbed-form__body` when an aside is present)
2. `FormShellChildren` when `<Form stickyFooter>` is docked (`documentScroll` and `externalFooter` false)
3. Dashboard `CharacterBuilderFormColumn` (documented cross-owner use of the `ui-*` block)

The shell publishes form scroll chrome, floor gap, docked bar block size, and
`--rpg-content-bottom-inset`. It does not publish `--rpg-content-top-inset`; the master-detail list
utility resolves that viewport total from app chrome, page heading, and form chrome in scope.
`TabbedForm` with `externalFooter` (drawer, dialog) skips the docked shell; footer chrome is
portaled, so page `--rpg-*` contracts do not apply inside the overlay.

Optional `aside` (inside `FormProvider`) + `tabRowTrailing` for a compact tab-row action. At `xl`
the body is a full-width two-column grid (form `minmax(0, 1fr)` + aside `280px`; at `2xl` the same
form track + aside `21rem`); the footer stays in the form column below the scroll body
(not a separate grid row). `activeTabId` is on
`TabbedFormChromeContext`.

Non-field tab intro copy: `TabbedFormTab.header`. Omit `fields` for content-only panels.

See [forms hub — TabbedForm](../forms.md#tabbedform).

## FormSaveFooter & actions

```tsx
footer={(form) => (
  <FormSaveFooter
    pending={mutation.isPending || form.formState.isSubmitting}
    isSuccess={mutation.isSuccess}
    submitLabel="Save changes"
    successMessage="Changes saved."
  />
)}
```

`FormFooterActions` for multi-button footers — pass `submitDisabled` when validity or dirty
state should block submit, and `secondaryDisabled` to disable Cancel/Discard (defaults to
`pending` so secondaries disable during submit):

```tsx
footer={(form) => (
  <FormFooterActions
    pending={mutation.isPending || form.formState.isSubmitting}
    submitDisabled={!form.formState.isDirty || !form.formState.isValid}
    secondary={
      <Button type="button" variant="outline" onClick={() => form.reset()}>
        Discard changes
      </Button>
    }
    submitLabel="Save changes"
  />
)}
```

`<Form stickyFooter>` and `<TabbedForm>` wrap footers in `FormActionsBar`.

## Wizard steps

Use `<WizardStepForm>` inside `<Wizard>` — `mode="onChange"`, Back-restore from accumulated
values, submit via `completeStep`.

```tsx
<Wizard steps={STEPS} onComplete={onComplete}>
  <WizardStepForm schema={identitySchema} fields={identityFields} />
  <WizardStepForm schema={rulesSchema} fields={rulesFields} />
  <ReviewStep />
</Wizard>
```

Keep step values **flat**; map to API shape in `onComplete`. Review step: plain `<form>` +
`useWizard().complete()`. See [package README — Wizard pattern](../../README.md#wizard-pattern).

## FormCard + Form

`FormCard` is thin generic [`Card`](../../README.md) chrome (`header` prop) — render one `<Form>` child for a single RHF surface. Optional `density` on `Card` (`comfortable` default, `spacious` for larger titles) applies to the wrapped shell only.

```tsx
<FormCard title="Log in" description="Welcome back." className="w-full max-w-sm">
  <Form
    schema={loginInputSchema}
    fields={fields}
    onSubmit={onSubmit}
    formError={formError}
    contentClassName={formCardContentClass}
    footer={(form) => (
      <CardFooter className="flex-col items-stretch gap-3">
        <SubmitButton pending={form.formState.isSubmitting}>Log in</SubmitButton>
      </CardFooter>
    )}
  />
</FormCard>
```

- Pass `contentClassName={formCardContentClass}` — `<Form>` fields are padding-free.
- Use footer **function** when pending comes from `form.formState.isSubmitting`.

## Storybook recipes

Copy runnable examples from Storybook rather than docs:

| Recipe           | Storybook path                                                            |
| ---------------- | ------------------------------------------------------------------------- |
| Multi-group form | `Forms/Form` — [form.stories.tsx](../../src/form/shells/form.stories.tsx) |
| XdY dice         | `Recipes/DiceNotation`, `Forms/DiceFormulaField`                          |
| Input unit row   | `FieldRow/LabeledRowWithInputUnit`                                        |
| Input select row | `FieldRow/LabeledRowWithInputSelect`                                      |
| Dice formula row | `FieldRow/LabeledRowWithDiceFormula`                                      |
