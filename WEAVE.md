# Weave foundation / GGDS provenance

Weave is the Tech Buddys community's local interface foundation, **not an official
government design system or a Government of Ghana website**. Its Poppins typography, decorative geometry and community identity remain Tech
Buddys' design. V10 uses GGDS v0.6.2 semantic roles, component behaviour and spacing, mapped to the actual Tech Buddys brand palette. This is a reviewable starting point for the community, not
approval of a complete design system or a production technology stack.

## Upstream verified

GGDS `v0.6.2`, with both [@ggds/css](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/css/package.json)
and [@ggds/tokens](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/tokens/package.json)
declaring version 0.6.2 and Apache-2.0. The actual upstream source was fetched
and inspected at that tag, rather than assuming details from screenshots.

The upstream [licence notice](https://github.com/ghana-gds/ggds/blob/v0.6.2/LICENSE.md)
makes CSS, tokens, components, tests, and documentation Apache-2.0. Ghana's
flag/national emblems and ministry/agency marks are excluded. None of those
assets, names, themes or implied endorsements are copied here. The upstream
LICENSE is included verbatim in `ggds-license.txt`. No upstream NOTICE file
was present at `v0.6.2` when checked.

`weave.css` is a **modified, scoped adaptation**, not the official compiled
GGDS CSS or a claim of complete API coverage. Preserve its provenance header,
this notice and licence when redistributing. Changes include namespaced
Weave tokens, local logo-derived semantic colour mappings and local font, narrower subset, mobile control
floor, forced-colours enhancement, existing markup compatibility, and omission
of government themes and unrelated components.

| Upstream source | Behaviour or value reused |
|---|---|
| [tokens.json](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/tokens/tokens.json) | 4/8/12/16/24/32/48px spacing rhythm, 44px target, 4/8px radii, 15/17/20px type steps, 1.2/1.6 leading, 120ms timing and standard easing. Only a small subset. |
| [base.css](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/css/src/base.css) | Two-colour high-visibility keyboard-focus ring with local colour mappings. |
| [button.css](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/css/src/components/button.css) | Inline-flex, target floor, primary/secondary/quiet, disabled, wrapping button groups. |
| [field.css](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/css/src/components/field.css) | Visible label, hint, native controls, minimum touch size, 16px mobile field font, textarea resize, invalid-state border + error message. |
| [notice.css](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/css/src/components/notice.css) | Inline-start accent, meaningful text, variants. |
| [error-summary.css](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/css/src/components/error-summary.css) | Bordered error summary with links to invalid fields. |
| [skip-link.css](https://github.com/ghana-gds/ggds/blob/v0.6.2/packages/css/src/components/skip-link.css) | Visually hidden until focused; revealed ahead of navigation. |

## Integration

Load `weave.css` **after** existing site CSS on every HTML route. It styles
current `.draft` forms, `.draft-actions`, `.skip` and header navigation
without replacing editorial artwork, body typography or layout. With native
controls, form validity and no-JS reading continue to work. No CDN, package
install or new JavaScript dependency is needed.

For new markup, use these genuine upstream class names where supported by the
subset. Don't apply classes to decorative elements in place of semantics.

```html
<a class="skip" href="#main">Skip to content</a>
<main id="main" tabindex="-1">
  <div class="ggds-field">
    <label class="ggds-label" for="idea">Project idea (required)</label>
    <p class="ggds-hint" id="idea-hint">Do not include private data.</p>
    <textarea class="ggds-textarea" id="idea" name="body"
      required maxlength="600" aria-describedby="idea-hint"></textarea>
  </div>
  <div class="ggds-button-group">
    <button class="ggds-button" type="submit">Review on GitHub</button>
    <button class="ggds-button ggds-button--secondary" type="button">Copy text</button>
  </div>
  <p role="status" aria-live="polite" class="ggds-notice" hidden></p>
</main>
```

- Keep existing labels if nested correctly; explicit `for` + `id` is ideal.
  Give hint/privacy copy an ID and use `aria-describedby` on the control.
- Use `aria-invalid="true"` only after validation fails. Associate the ID of the
  visible `.ggds-error-message` with `aria-describedby`; remove both once
  resolved. Native required/maxlength validation remains the baseline.
- If showing an error summary, use `.ggds-error-summary` with `tabindex="-1"`
  and focus it after failure; links should target each actual invalid input.
- State text must communicate meaning without relying on colour; use
  `.ggds-notice--warning` for offline drafts alongside an explicit
  "Saved on this device" message, and `.ggds-notice--success` only when an
  operation really succeeded. Dynamically revealed statuses should be announced
  via the real live region; avoid creating duplicate live regions.
- Do not falsely say a draft has been submitted. The existing public GitHub
  handoff requires connection, authenticated review and intentional posting.
- Use native `disabled` on disabled buttons. `aria-disabled` on links/buttons
  is only descriptive and needs the actual action suppressed; no fake control.
- Maintain `aria-current="page"`, mobile-menu `aria-expanded` and label,
  skip target, and native nav/landmark semantics. No focus trap unless modal.
- Cache `weave.css` like existing static styles, with versioned worker invalidation.
  Licence is a redistribution requirement; it need not be precached for UI.

## Acceptance and evidence

Local arithmetic (WCAG relative luminance) for selected local colour pairs:
ink/white 14.48:1, teal/white 6.67:1, caption/white 9.53:1,
danger/pale-danger 7.33:1, control-border/white 4.71:1,
ink/info-surface 13.34:1, warning/pale-warning 7.38:1, focus-gold/dark-halo
8.89:1. These are selected pair checks, not whole-site WCAG conformance.

Integration acceptance: test keyboard from first Tab through nav and each
form; visible 2-colour focus ring on every surface; 44px primary controls;
320/360/375/390/430px reflow + desktop; 200% text zoom; no invisible controls;
required errors and honest online/offline status; native typing without iOS
zoom; reduced motion; manual screen-reader announcement checks; forced-colours
focus; all nine routes available offline with cached CSS and no network CSS.
Measure actual transfer and document physical-device gaps.

Stylesheet is under 2 KiB gzip in isolation; no new runtime files beyond
`weave.css` and no web-font downloads in this layer. Existing logo/font/route
cache totals are separate. This is not a certification, not a test result for
the combined site, and not proof of government-specific `@ggds/check` success.
Use ordinary automated accessibility/browser and manual tests for the community.

## V10 logo-first colour and collective story

The unchanged approved Tech Buddys mark has dominant opaque RGB samples:
near-black `#010101`, green `#01b033`, amber `#fec704`, and orange
`#fe4802`. These are used in the geometric artwork only; the interface is
ink-first, with white and soft neutral surfaces, a darker accessible green
`#006c2f` for primary actions, muted `#4a574e`, border `#dce3dd`,
control `#5d7062`, and upstream two-tone focus `#ffbf47`/`#0b0c0c`.
Status colours remain differentiated and accompanied by text.
These local mappings are **not the official GGDS colour values**. The actual
design-system patterns, spacing, type scale, touch-target floor, and keyboard
behaviour remain. No government identity or symbols are used.

The story represents the collective rather than individual people. All
nine pages share the same typography, primary actions and surface hierarchy;
colour is used in the illustration and small accents, not random full-page
yellow or blue surfaces. No unconfirmed event is presented as scheduled.
