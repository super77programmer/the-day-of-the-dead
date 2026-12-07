#!/usr/bin/env node
/** Rebuild the printable brochure, live presentation guide, and source register from current site data. */
import {spawnSync} from 'node:child_process';
import {groupRoster,sources,timeline,brochurePanels} from '../src/academics/data.mjs';
import {guideSections,totalSeconds} from '../src/academics/guide-data.mjs';
import {classPresentationRequirements,schoolFeedbackSurvey,schoolScheduleNotes,schoolSubmissionRules} from '../src/project-requirements.mjs';
import {classroomRoute} from '../src/academics/classroom-route.mjs';

const payload={
 date:'24 November 2026',
 roster:groupRoster.map(person=>person.name),
 route:classroomRoute,
 guideSeconds:totalSeconds(),
 guide:guideSections.map(section=>({
  ...section,speaker:groupRoster[section.slot-1]?.name??`Speaker ${section.slot}`,
 })),
 sources:Object.entries(sources).map(([key,value])=>({key,...value})),
 timeline,
 brochure:brochurePanels,
 classPresentation:classPresentationRequirements,
 feedbackSurvey:schoolFeedbackSurvey,
 scheduleNotes:schoolScheduleNotes,
 submissionRules:schoolSubmissionRules,
 schoolBriefFile:'school-brief-latest.pdf',
};
const result=spawnSync('python',['tools/render-support-pdfs.py'],{input:JSON.stringify(payload),encoding:'utf8',stdio:['pipe','inherit','inherit']});
if(result.error)throw result.error;
if(result.status!==0)process.exit(result.status??1);
