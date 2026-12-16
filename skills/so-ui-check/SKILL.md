---
name: so-ui-check
description: Independently verify visual presentation and interaction in the form people experience them. Use when visual presentation or interaction is material to the requested outcome, established quality target or a concrete presentation risk.
---

# SO UI Check

Keep tests isolated. Simulate external effects such as printing or sending before exercising their controls. Confirm the substitute is active in the actual page. If a native dialog opens or a call times out, stop interacting with that surface. Never send global keystrokes or guess which window has focus.

First identify the candidate and the actual viewing conditions that matter. For each required state, pair rendered evidence with what you observed. Mark missing states unverified. For a Waydriver handoff, return the candidate and evidence paths to the conductor without claiming another unit.

For a local web project, use the project's preview or an isolated browser test. If the browser disallows local files, serve only the intended public assets on loopback. Keep the existing browser permissions. Use the actual host's review tools. When an external observer is available through the requester, send the candidate, viewing steps and precise questions through the current conversation. Avoid searching unrelated session data or environment variables for a contact route.

When the current reviewer cannot see rendered output, save the relevant states and viewing conditions and hand them to an available vision-capable reviewer. If none is available, mark visual acceptance open and request the missing inspection. Pixel statistics, DOM checks and screenshots nobody inspected cannot establish visual quality. Continue independent interaction checks. At the smallest relevant width and height, compare headings, controls and instructions against viewport and clipping bounds. Verify that offscreen content can actually be reached.

Exercise real content at the smallest supported size. Use a long unbroken value up to the accepted limit. Check for horizontal overflow, overlap and actions pushed out of reach. Repeat with ordinary words to catch columns that wrap a short name across several lines. Walk through empty, one, several and back to one or zero. Read the resulting labels, units and messages. Verify button wording predicts its immediate action. Check contrast on muted instructions and secondary actions.

For a distinctive design request, translate the person's words into observable qualities before the first slice. Inspect the whole composition at entry and during use. Point to what carries the identity in hierarchy, typography, shapes, surface, controls and feedback. If removing a title or a decorative motif leaves a generic interface, reopen the design. Compare against an available reference at matched viewing conditions and explain consequential differences. Inspect the first screen before deferring refinements.

Review how the output communicates and supports its intended use. Judge hierarchy, legibility, labels, visual relationships and navigation or interaction where present. Apply the relevant design system, template or host-product conventions.

Inspect the output in its delivered medium and viewing conditions. Source alone cannot prove appearance, interaction, accessibility or medium fit. Use a renderer or viewer appropriate to that medium and retain rendered evidence; exercise interaction where the output supports it.

Independent verification starts in a fresh context with the accepted contract, candidate identity, and relevant project constraints, without inherited builder conversation or rationale. A review performed in the builder's context remains self-verification.

Treat the project's design system as the source of truth. When none exists, verify coherent reusable visual conventions appropriate to the surface.

Exercise the relevant combinations of:

- light, dark, and system appearance;
- representative wide and narrow layouts, orientation, zoom, and content density;
- keyboard, focus, pointer, touch, assistive names, contrast, and reduced motion;
- loading, empty, validation, saving, success, failure, offline, permission, and destructive-confirmation states that can occur;
- long translated text, dynamic values, overflow, and RTL when localization is applicable or future support is an accepted design constraint;
- platform navigation and interaction conventions, hierarchy, continuity, and recovery from errors.

Derive relevant sizes, pages, states and standards from the artifact, medium and intended use. For interfaces, include the relevant platform conventions and interaction states. Use current market practice when project rules leave a consequential point open.

Bind findings and screenshots to the frozen candidate. Report defects, evidence boundaries, and coverage separately. Leave maintained product unchanged, return repairs to the implementation owner, and recheck affected states against the new candidate. When an issue is unjustified residue, coordinate with the applicable artifact-quality capability; report the concrete presentation effect without making an aesthetic resemblance the verdict.

Document-level fit does not prove component text is readable. Inspect all changed visuals at their delivered scale beside surrounding text, including embedded views. Check essential labels in the intended initial view, as well as clipping and stale layouts; source font sizes and container bounds do not establish rendered legibility. Return evidence in-channel; create no report or run-state artifact unless requested.
