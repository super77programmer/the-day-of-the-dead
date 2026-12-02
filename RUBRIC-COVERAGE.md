# Project requirement coverage map

This map links the project handouts currently in `public/project/` to the site surface that presents, uses, or links each resource. It is an evidence map—not a mark-award claim. The complete official classroom rubric/task sheets and any last-year rubric are not in this repository, so exact mark weights and unprovided criteria cannot be certified. Prepared documents are drafts; recordings, personal reflection, teacher approval and submission remain student/classroom work.

| Project PDF | Requirement / required sections checked | Where the site shows it |
|---|---|---|
| `brochure.pdf` | Visitor-facing cultural context, respectful visiting, ofrenda elements, sourced US timeline and cause/effect model | Academic Journey → Culture/History; brochure download in `src/academics/documents.ts`; timeline content in `src/project-requirements.mjs` |
| `car-road-math.pdf` | Measured game model, six equations/domains, ranges, five continuous joins, quadratic derivation and measured jump | Academic Journey → Mathematics; maths learning exhibit and supporting download (`src/project-requirements.mjs`, `src/academics/documents.ts`) |
| `cd-proof.pdf` | Front/back physical sizes and resolution, title/logo/images, summary, sponsor statement, barcode and copyright | Academic Journey → Design; GIMP cover files and print proof (`src/academics/subject-pages.ts`, `src/academics/documents.ts`) |
| `french-interview.pdf` | French journalist/tourist interview in Mexico, complete dialogue, English translations, vocabulary and storyboard/reference film | Academic Journey → French / Production; downloadable interview in `src/academics/documents.ts` |
| `german-interview.pdf` | Eight-panel German comic, journalist/tourist dialogue, English translation, Task Sheet 1 and speaking prompts | Academic Journey → German / Production; German comic resource in `src/academics/subject-pages.ts` and `src/academics/documents.ts` |
| `group-recording-pack.pdf` | Seven-speaker recording plan, filming order, language voice work, editing checklist and evidence/hand-in notes | Academic Journey → Presentation/Production resources; recording guidance in `docs/group-recording.md` |
| `math.pdf` | Six-piece path equations and domains, derivation/work, graph consistency and joins | Academic Journey → Mathematics; requirement checks and calculations link in `src/project-requirements.mjs` |
| `presentation.pdf` | Editable student presentation structure supporting the group’s English showcase | Academic Journey → Presentation resources; editable presentation is listed in `src/academics/documents.ts` |
| `reflection.pdf` | Individual reflection prompts and student-authored responses (not supplied answers) | Academic Journey → Reflection; Step 10 and submission note in `src/project-requirements.mjs` and `src/academics/documents.ts` |
| `requirements.pdf` | School hand-in checklist, official Classroom rubric/task-sheet reminder, ten-step sequence, pending student work | Project requirements map / Academic Journey; canonical ten-step content in `src/project-requirements.mjs` |
| `research.pdf` | Background research, source pointers and verification limitations | Academic Journey → Culture/Science; linked research resource in `src/academics/documents.ts` |
| `route-graph.pdf` | Graph of all six functions, labelled axes, vertices and endpoint/join coordinates | Academic Journey → Mathematics; route-graph download and graph learning object (`src/project-requirements.mjs`) |
| `science-poster.pdf` | Eighteen labelled skeletal parts, antagonistic muscles, three joint types and conceptual preservation/material roles | Academic Journey → Biology/Chemistry; anatomy and science requirements in `src/project-requirements.mjs` |
| `sources.pdf` | Source register, claim/source links and limits on verification | Academic Journey → Culture/History and source links on reading exhibits (`src/academics/documents.ts`) |
| `story.pdf` | Complete fictional story and narrative elements; explicitly an optional archive, not required English hand-in | Story room / English reading shelf; optional status and story file in `src/project-requirements.mjs` and `src/academics/documents.ts` |
| `teacher-guide.pdf` | Teacher preview, learning route, station order and evidence/reference limitations | Teacher/project guide download; site route and reading alternatives summarized in `docs/in-world-learning.md` |
| `team-guide.pdf` | Group presentation script, speaker/checkpoint order and timed presentation | Presentation Mode / team guide; team-guide resource in `src/academics/documents.ts` |
| `video-script.pdf` | Group promo script, all-speaker participation, French/German passages, persuasive content and edit/runtime guidance | Academic Journey → English/Presentation; Step 8 checks in `src/project-requirements.mjs` and `docs/group-recording.md` |

## Automated coverage guard

`tests/project-pdf-content.test.mjs` extracts selectable PDF text and checks for a small set of stable, representative section markers in all 18 PDFs. It also scans extracted PDF text for Arabic Unicode characters. This catches missing/replaced text sections, but cannot validate image-only content, visual layout, factual accuracy, rubric marks, student completion or teacher approval. A visual review and comparison with the official task sheets are still necessary.
