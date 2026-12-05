---
name: publish-use-case
description: Turn a verified AI business workflow lead (from X/Grok Bot, HN, Reddit, or an official blog) into a validated AIandBusiness.com entry with visual assets and social distribution kit.
---

# Publish a Verified AI Business Use Case

## Step 1: Verify the Lead
Before writing anything, verify:
1. There is a real, publicly accessible primary `https://` URL (`sourceUrl`).
2. The workflow solves a concrete business task across one of the 6 departments: `marketing`, `sales`, `support`, `operations`, `finance`, or `engineering`.
3. Every tool used maps to a valid slug in `src/data/tools.ts` (or add the tool cleanly to `src/data/tools.ts` first if it is a major standalone platform).

## Step 2: Capture Real Visuals (When Possible)
- Use a browser tool to capture 1–2 crisp screenshots (or a 10–20s silent `.mp4`/`.webm` clip) showing the real tool UI, config, or workflow output.
- Save assets in `public/media/use-cases/<slug>/` and reference them in frontmatter `media:`.
- Never generate fake UI screenshots.

## Step 3: Scaffold & Author the Entry
1. Run `npm run new:use-case <clean-kebab-slug>`.
2. Fill every frontmatter field honestly:
   - `readiness`: `ready_today`, `needs_setup`, or `experimental`
   - `before` & `after`: concrete manual vs. AI steps and realistic time/cost ranges
   - `caveats`: 2–3 real failure modes or privacy/compliance limits
   - `promptTemplate`: copy-ready prompt/workflow with `[bracketed placeholders]`
   - `videoHook`: one punchy non-clickbait opening sentence for 45s vertical video
3. Write concise body sections (`## What They Built`, `## Measured Reality`, `## Implementation Checklist`) totaling 180–450 words of direct, hype-free English.

## Step 4: Validate & Generate Multimedia Distribution Kit
```bash
npm run content:validate
npm run social:generate <slug>
npm run check:types
npm run build
```

## Step 5: Human Final Check & Publish
Present the summary, caveats, and generated `social-kits/<slug>/` preview to the editor. Once approved, commit and push (`git push`) so Vercel deploys the static site automatically.
