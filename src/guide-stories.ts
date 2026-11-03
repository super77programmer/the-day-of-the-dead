import {hostStories as original} from './host-stories';
import additional from './guide-stories.json';
export const hostStories:typeof original={...original,...additional};
