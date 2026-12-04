# Creative Boy — file claims (branch `arena-api/creative-boy`)

Role: creative direction and content — story, exhibit text, learning-object copy,
tour narration and pacing, Day of the Dead cultural accuracy, English + French + German.

Checked before claiming (git branches only, no other worktrees read):
`arena-api/polisher`, `arena-api/builder`, `arena-api/designer` have no commits beyond the
shared base and no CLAIMS file yet. `arena-api/tester` adds `tests/production-tour.mjs`;
`arena-api/auditor` adds `reports/fix1/baseline-accounting.md`. No overlap with the list below.

## Files I will create (all NEW)

| File | Purpose |
|---|---|
| `reports/creative-boy/CLAIMS.md` | this file |
| `reports/creative-boy/REPORT.md` | final report for the integrator and advisor |
| `reports/creative-boy/STORY-BIBLE.md` | story arc, voice, cultural guardrails, glossary |
| `reports/creative-boy/INTEGRATION.md` | suggested wiring points (no existing file is edited) |
| `reports/creative-boy/COPY-AUDIT.md` | generated read-only audit of existing in-app copy |
| `src/creative/remembrance-script.mjs` | trilingual (EN/FR/DE) narration for every journey stop + afterlife arrival |
| `src/creative/exhibit-placards.mjs` | short trilingual placards for each learning exhibit |
| `src/creative/narration-pacing.mjs` | reading-time and dwell pacing helpers |
| `src/creative/cultural-guardrails.mjs` | cultural-accuracy and language lint for copy |
| `tests/creative-remembrance-script.test.mjs` | node tests for the new modules |
| `tools/creative-copy-audit.mjs` | read-only audit that writes `reports/creative-boy/COPY-AUDIT.md` |

## Existing files

None are edited. Copy problems found in existing files (for example in
`src/tour2/stops.ts`) are **reported** in `REPORT.md` for the owning lane / integrator
rather than fixed here.
