import {spawnSync} from 'node:child_process';
import {requirementSteps,taskSheet1Requirements,groupRoles,schoolScheduleNotes,schoolBriefFile,classPresentationRequirements,schoolFeedbackSurvey,schoolSubmissionRules} from '../src/project-requirements.mjs';
import {classroomRoute} from '../src/academics/classroom-route.mjs';
const payload={
 title:'Paths of Remembrance',subtitle:'Class 10E · Group 2 · School hand-in checklist',
 briefUrl:`https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/project/${schoolBriefFile}`,
 taskSheet1:taskSheet1Requirements,roles:groupRoles,notes:schoolScheduleNotes,steps:requirementSteps,
 classPresentation:classPresentationRequirements,feedbackSurvey:schoolFeedbackSurvey,submissionRules:schoolSubmissionRules,
 route:classroomRoute.map(({subject,stop,title})=>({subject,stop,title})),
 handIn:[
  'Group story in editable Word and PDF.',
  'Printed Social Studies brochure and Task Sheet 2 calculations with matching graph.',
  'Teacher-approved Step 3 mobile app and a phone recording that shows the complete six-function route and every equation.',
  'Complete French and German Step 4 animated interviews with audible full dialogue and matching captions.',
  'CD front and back, layered source file in the teacher-approved editor, and print proof.',
  'Biology and Chemistry poster with readable labels, joint movement, paired muscles and pictured preservation materials and stages.',
  'Step 7 group promo link: 3–5 minutes, all seven students appearing and speaking, English, Arabic, at least three French or German sentences per student, four persuasive techniques, counterclaim and refutation.',
  'Each student’s Step 8 on-camera language video and Step 10 science reflection, submitted through the assigned Classroom activities.',
 ],
};
const result=spawnSync('python',['tools/render-requirements-pdf.py'],{input:JSON.stringify(payload),encoding:'utf8',stdio:['pipe','inherit','inherit']});
if(result.error)throw result.error;
if(result.status!==0)process.exit(result.status??1);
