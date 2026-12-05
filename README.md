# AIandBusiness.com 3.0

An independent, **100% free, non-commercial** library of verified AI business workflows, official tool release tracking (28 tools), and practical calculators for solo founders and lean teams.

- **Zero ads, zero affiliate links, zero paywalls.**
- **Agent-Native, Git-First Architecture:** All verified workflows live as schema-validated Markdown bundles in `src/content/use-cases/` (statically pre-rendered via Astro 6 SSG on Vercel), while Supabase handles only lightweight community state (`subscribers`, `submissions`, `use_case_upvotes`).
- **Visual & Multi-Format Ready:** Native screenshot lightbox, looping demo video support, data-driven `Before → Now` workflow diagrams, auto-generated editorial OG cards (`/og/[slug].svg`), and a built-in social/short-video asset generator (`npm run social:generate`).

## Local Commands

```bash
npm install
npm run dev                  # Local dev server
npm run content:validate     # Strict quality/anti-hype/link validation
npm run signals:fetch        # $0-API-cost HN/Reddit/Official RSS signal scout
npm run new:use-case <slug>  # Scaffold new use case + media folder
npm run social:generate <slug> # Generate X/LinkedIn poster, 4-slide carousel & 45s video script
npm run check:types          # Astro + TypeScript checks
npm run test                 # Automated content & integrity tests
npm run build                # Full static production build
```

## Database Migration (Optional Community Features)

Apply `supabase/migrations/202612050001_v3_community.sql` to enable persistent Weekly Digest subscriptions (`/api/subscribe`), community workflow submissions (`/api/submit`), and upvotes (`/api/upvote`). All read pages are 100% static and never depend on live database availability.

## Operating With Local AI Agents

See [AGENTS.md](./AGENTS.md) and `.agents/skills/publish-use-case/SKILL.md` for the standardized operating protocol compatible with Claude Code, Gemini/Antigravity, Hermes Agent + local oMLX, and Grok Bot signal feeds.
