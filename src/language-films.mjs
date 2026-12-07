export const frenchInterviewPoster='/project/interviews/fr.jpg';
export const germanInterviewPoster='/project/interviews/de.jpg';
export const germanComicFilmPoster='/project/interviews/de-comic.jpg';

export function classroomInterviewPoster(language){
 return language==='de'?germanInterviewPoster:frenchInterviewPoster;
}

/** Full classroom editions, with captions enabled on first play. */
export function classroomInterviewSources(language) {
 const code=language==='de'?'de':'fr';
 return `<source src="/project/interviews/${code}.mp4" type="video/mp4">
 <track kind="captions" srclang="${code}" label="${code==='fr'?'Français':'Deutsch'}" src="/project/interviews/${code}.vtt" default>`;
}

export function captionedInterview(language) {
 const french=language==='fr';
 const name=french?'French':'German';
 return `<details class="class-resource"><summary>Watch the full ${name} interview with captions</summary>
 <video class="language-theatre-video" controls playsinline preload="none" poster="${classroomInterviewPoster(language)}" aria-label="${name} reporter and tourist interview">
 ${classroomInterviewSources(language)}
 </video><p>${french?'Camille and Alex’s interview includes timed captions. Student speaking assignments are recorded separately.':'Das Interview hat zeitlich abgestimmte Untertitel. Die mündliche Einzelaufgabe wird separat aufgenommen.'}</p></details>`;
}

export function germanComicFilmSources(){
 return '<source src="/project/interviews/german-bonus-final-d8aad342.mp4" type="video/mp4">';
}
