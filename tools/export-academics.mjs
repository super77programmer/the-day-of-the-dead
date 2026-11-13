#!/usr/bin/env node
/** Prints the story and its analysis as JSON for tools/build-story-docx.py. */
import {storyParts,storyTitle,storyWordCount} from '../src/story-pages.mjs';
import {storyElements,literaryDevices} from '../src/academics/data.mjs';
process.stdout.write(JSON.stringify({title:storyTitle,words:storyWordCount,parts:storyParts,elements:storyElements,devices:literaryDevices}));
