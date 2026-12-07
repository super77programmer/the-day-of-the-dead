#!/usr/bin/env node
/** Build current French and German school-language packs from the website's source data. */
import {spawnSync} from 'node:child_process';
import interviews from '../src/language-interviews.json' with {type:'json'};
import {
  frenchTask1, frenchIndividualPrompts, frenchVocabulary, frenchGrammar,
  germanComic, germanVocabulary, germanGrammar, storyboard, sources, groupRoster,
} from '../src/academics/data.mjs';

const result=spawnSync('python',['tools/render-language-pdfs.py',...process.argv.slice(2)],{
 input:JSON.stringify({interviews,frenchTask1,frenchIndividualPrompts,frenchVocabulary,frenchGrammar,germanComic,germanVocabulary,germanGrammar,storyboard,sources,groupRoster}),
 encoding:'utf8',stdio:['pipe','inherit','inherit'],
});
if(result.error)throw result.error;
if(result.status!==0)process.exit(result.status??1);
