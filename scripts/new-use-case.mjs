#!/usr/bin/env node
/**
 * Scaffold a new verified Business Use Case markdown file + media asset directory.
 * Usage: npm run new:use-case <clean-kebab-slug>
 */
import fs from 'node:fs';
import path from 'node:path';

const slug = (process.argv[2] || '').trim().toLowerCase();
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 8) {
  console.error('Usage: npm run new:use-case <clean-kebab-slug-at-least-8-chars>');
  process.exit(1);
}

const mdPath = path.join(process.cwd(), 'src/content/use-cases', `${slug}.md`);
const mediaDir = path.join(process.cwd(), 'public/media/use-cases', slug);

if (fs.existsSync(mdPath)) {
  console.error(`File already exists: ${mdPath}`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const template = `---
title: "Replace With Concrete Business Workflow Title"
tagline: "One crisp sentence explaining what this workflow automates and for whom."
department: "operations"
jobSlug: "automate-back-office-operations"
readiness: "ready_today"
teamSize: "solo"
tools: ["anthropic"]
impactMetric: "Concrete time or quality outcome"
estimatedMonthlyCost: "$20/mo"
setupTime: "30 minutes"
before:
  summary: "Describe the prior manual process honestly."
  timeOrCost: "X hours/week"
  steps:
    - "Manual step 1"
    - "Manual step 2"
after:
  summary: "Describe the AI-assisted workflow clearly."
  timeOrCost: "Y minutes review"
  steps:
    - label: "Step 1 label"
      detail: "Concrete action taken."
      tool: "anthropic"
    - label: "Step 2 label"
      detail: "Concrete output and human check."
caveats:
  - "State a real limitation, failure mode, or privacy boundary."
promptTitle: "Copy-Ready Prompt Title"
promptTemplate: |
  Write a concrete prompt here with [bracketed placeholder] variables so readers can adapt it immediately.
sourceName: "Primary Source Name"
sourceUrl: "https://example.org/replace-with-real-source"
sourceType: "official_docs"
publishedAt: "${today}"
featured: false
media: []
videoHook: "One punchy non-clickbait hook sentence for a 45s vertical video."
---

## What They Built

Explain the concrete setup and why it works for a solo founder or lean team.

## Measured Reality

State only verified results or transparent assumptions—never invent unverified revenue figures.

## Implementation Checklist

1. Step one.
2. Step two.
3. Step three.
`;

fs.mkdirSync(mediaDir, { recursive: true });
fs.writeFileSync(mdPath, template);
console.log(`✓ Created ${mdPath}`);
console.log(`✓ Created media folder ${mediaDir} (drop screenshots or .mp4 clips here)`);
