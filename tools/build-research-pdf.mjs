#!/usr/bin/env node
/** Rebuild the subject research companion from the current website's academic data. */
import {spawnSync} from 'node:child_process';
import {
  boneChemistry, englishPersuasion, embalming, frenchTask1, germanComic, groupRoster,
  ictTask1, joints, mathEverydayQuadratics, movement, scienceTask1Extras,
  socialTask1States, sources, traditions,
} from '../src/academics/data.mjs';
import {schoolBriefFile, requirementSteps, schoolSubmissionRules, schoolScheduleNotes} from '../src/project-requirements.mjs';

const payload={
 date:'24 November 2026',
 roster:groupRoster.map(person=>person.name),
 math:mathEverydayQuadratics,
 social:socialTask1States,
 traditions,
 persuasion:englishPersuasion,
 boneCounts:scienceTask1Extras.boneCounts,
 marigoldChemistry:scienceTask1Extras.marigoldChemistry,
 incenseReaction:scienceTask1Extras.incenseReaction,
 boneChemistry,
 embalming,
 movement,
 joints,
 french:frenchTask1,
 german:germanComic.taskSheet1,
 germanComic:{title:germanComic.title,authors:germanComic.authors,panels:germanComic.panels.length},
 ict:ictTask1,
 sources,
 schoolBriefFile,
 requirementSteps,
 schoolSubmissionRules,
 schoolScheduleNotes,
};
const result=spawnSync('python',['tools/render-research-pdf.py'],{input:JSON.stringify(payload),encoding:'utf8',stdio:['pipe','inherit','inherit']});
if(result.error)throw result.error;
if(result.status!==0)process.exit(result.status??1);
