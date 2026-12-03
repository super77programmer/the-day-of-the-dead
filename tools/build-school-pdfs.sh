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
import {requirementSteps} from './src/project-requirements.mjs';
const origin='https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site';
console.log('# School hand-in checklist\n\nPaths of Remembrance · Class 10E Group 2\n\nThe Academic Journey tracks visits on this device. School work is handed in through the assigned Google Classroom activities. Use the official Task Sheets and grading rubrics from Classroom.\n');
for(const step of requirementSteps){
 console.log(`## Step ${step.step} · ${step.title}\n\n${step.checks.map(item=>'- '+item).join('\n')}\n\n${step.remaining}\n\n${step.files.map(([label,file])=>`[${label}](${origin}/project/${file})`).join(' · ')}\n`);
}
JS
export SOURCE_DATE_EPOCH=1795219200
pandoc_args=(--pdf-engine=xelatex -V 'mainfont=DejaVu Sans' -V geometry:margin=19mm -V papersize=a4 -V colorlinks=true -V linkcolor=Maroon -V urlcolor=Maroon)
pandoc docs/group-recording.md "${pandoc_args[@]}" --include-in-header="$build_dir/rtl.tex" -o public/project/video-script.pdf
pandoc "$build_dir/requirements.md" "${pandoc_args[@]}" -o public/project/requirements.pdf
