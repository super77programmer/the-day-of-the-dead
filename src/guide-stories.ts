import {hostStories as original} from './host-stories';
import afterlife from './afterlife-stories.json';
import additional from './guide-stories.json';
export const hostStories:typeof original={...original,...additional,...afterlife};
