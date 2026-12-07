#!/usr/bin/env bash
# Rebuild the two written school handouts from public sources.
set -euo pipefail
cd "$(dirname "$0")/.."
build_dir=$(mktemp -d)
trap 'rm -rf -- "$build_dir"' EXIT
cat > "$build_dir/rtl.tex" <<'TEX'
\ifdefined\XeTeXversion
  \ifdefined\RTL\else
    \TeXXeTstate=1
    \newenvironment{RTL}{\beginR}{\endR}
    \newenvironment{LTR}{\beginL}{\endL}
  \fi
\fi
TEX
node --input-type=module - > "$build_dir/requirements.md" <<'JS'
import {requirementSteps,taskSheet1Requirements,groupRoles,schoolScheduleNotes,schoolBriefFile} from './src/project-requirements.mjs';
const origin='https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site';
console.log(`# School hand-in checklist\n\nPaths of Remembrance · Class 10E Group 2\n\nThis checklist follows the latest school brief. The official Task Sheets, exact science-reflection questions, rubric and submission links are in Google Classroom.\n\n[Open the latest school brief (PDF)](${origin}/project/${schoolBriefFile})\n\n## Individual · Task Sheet 1\n\nThe student reports completing this individual sheet; this website cannot verify photographs or the Classroom submission.\n`);
for(const group of taskSheet1Requirements)console.log(`### ${group.subject}\n\n${group.checks.map(item=>'- '+item).join('\n')}\n`);
console.log('## Group organisation\n\nThe school lists five group functions and asks the group to decide who covers them. Record names and share responsibility across all seven members.\n');
for(const role of groupRoles)console.log(`- **${role.title}:** ${role.detail}`);
for(const step of requirementSteps){
 console.log(`## ${step.step} · ${step.title}\n\n${step.checks.map(item=>'- '+item).join('\n')}\n\n${step.remaining}\n\n${step.files.map(([label,file])=>`[${label}](${/^https?:\\/\\//i.test(file)?file:file.startsWith('/')?`${origin}${file}`:`${origin}/project/${file}`})`).join(' · ')}\n`);
}
console.log('## School schedule and teacher checks\n\n'+schoolScheduleNotes.map(note=>'- '+note).join('\n')+'\n');
console.log('## Important hand-in evidence\n\nKeep the original Task Sheet 2 calculations and graph, the phone screen recording of the maths app, both animated interviews with complete audio and captions, the GIMP/Photoshop source file requested by the teacher, the group promo link, each student’s Step 8 language video, and each student’s Step 10 science reflection. A website checklist or saved evidence link is not proof of teacher submission.\n');
JS
export SOURCE_DATE_EPOCH=1795219200
pandoc_args=(--pdf-engine=xelatex -V 'mainfont=DejaVu Sans' -V geometry:margin=19mm -V papersize=a4 -V colorlinks=true -V linkcolor=Maroon -V urlcolor=Maroon)
pandoc docs/group-recording.md "${pandoc_args[@]}" --include-in-header="$build_dir/rtl.tex" -o public/project/video-script.pdf
pandoc "$build_dir/requirements.md" "${pandoc_args[@]}" -o public/project/requirements.pdf
