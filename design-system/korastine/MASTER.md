# KORASTINE — shared design system

Status: project-specific baseline, not a redesign or generated upstream recommendation. Preserve existing approved green/navy/gold identity, existing typography and brand assets; derive exact tokens from the current CSS. Apply UI/UX Pro Max recommendations selectively, never replace the identity without approval.

## Quality principles
- Editorial sports product, not generic SaaS/AI landing page. Prioritize scores, team names, match time and live state.
- Consistent semantic colors, spacing, iconography, card radii and type hierarchy. Reuse existing components; avoid decorative gradients, excessive pills, giant headings and repeated marketing copy.
- Arabic RTL navigation and content, explicit direction for English team names where already required, scores and times. Keep long names readable; fixed symmetrical crest slots, preserve image proportions.
- Dark/light themes, accessible focus, 4.5:1 normal text contrast, 44px touch targets for primary interactive controls, reduced motion, keyboard navigation. Never rely on color alone.
- Mobile first; verify 320, 390, 768, 1280 and 1440 px. No accidental overflow, overlap, clipping or layout shifts. Do not break current bottom navigation or deep links.
- Fast first render, no new blocking dependencies, reserve image space and reuse existing asset caching. Motion is purposeful, subtle, disabled for reduced-motion users; no continuous decorative animations.
- Keep truthfulness: unavailable data stays unavailable; preserve exact illustrative-image caption «صورة تعبيرية». Do not insert AI labels into ordinary interface branding.

## Acceptance
Before UI merge, check Chromium and WebKit, both themes, mobile and desktop, keyboard, long names, missing assets, loading/empty/error states, live updates, navigation and regressions. Compare performance against current main. Preserve all previously approved features. Do not claim visual or browser acceptance from syntax tests alone.
