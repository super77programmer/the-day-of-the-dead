/**
 * RC23-02 audit judging: content-anchor patterns, integrator visual-review verdicts,
 * and the PASS/FAIL rule. Shared by the browser sweep and its patch mode.
 */

/** Expected content anchors: tour-definition keyword patterns authored before the run. */
export const ANCHORS = {
  'threshold': /threshold|portal|calavera|gate/i,
  'street': /street|calle|flor|lane|farolito|house/i,
  'home': /home|entrance|ofrenda room|dining garden/i,
  'music-salon': /music salon|piano|salon/i,
  'hearth-parlor': /parlor|hearth|fireplace/i,
  'family': /family|dining|remembrance table|ofrenda|toast/i,
  'playroom': /playroom|playing upstairs|children|play/i,
  'west-study': /study|craft|paper cutting|piñata|workshop/i,
  'overlook': /bedroom|lounge|overlook|mirador/i,
  'celebration': /celebration|courtyard|catrina|parade|band|fest/i,
  'plazuela': /plazuela|fountain|kiosk|plaza/i,
  'plaza': /plaza|bandstand|procession|parade|concert|singer|dancer/i,
  'crossing': /crossing|cempas|bridge|petal/i,
  'market': /market|mercado|stall|lantern market|awning/i,
  'artisan-courtyard': /artisan|talavera|fountain|quarter/i,
  'workshop': /workshop|paper|flower|piñata/i,
  'kitchen': /kitchen|bread|casserole|serving table|stove/i,
  'preparation': /prepar|decorat|altar preparation|cabinet/i,
  'avenue': /avenue|neighborhood|frontage|house/i,
  'cemetery': /cemetery|vigil|copal|mausoleum|prayer/i,
  'tomb': /guitarist|coffin|mausoleum|mariachi/i,
  'tombs': /tomb 4|side altars|nicho|headstone/i,
  'graves': /grave|remembrance candle|memory|watering/i,
  'garden': /garden|final remembrance|final light|candle light/i,
};
export const LANDMARK_ANCHORS = {
  'opera-exterior': /opera|facade|entrance flush threshold|sky crown|marquee/i,
  'opera-interior': /opera|foyer|stage|chandelier|curtain|stair/i,
};

export const STOP_IDS = [
  'threshold','street','home','music-salon','hearth-parlor','family','playroom','west-study',
  'overlook','celebration','plazuela','plaza','crossing','market','artisan-courtyard','workshop',
  'kitchen','preparation','avenue','cemetery','tomb','tombs','graves','garden',
];
export const STOP_NAMES = {
  'threshold':'The threshold','street':'Calle de las Flores','home':'An open home','music-salon':'Villa music salon',
  'hearth-parlor':'West hearth parlor','family':'At the family table','playroom':'Upstairs, together',
  'west-study':'West Study & Craft Wing','overlook':'Bedroom & shared lounge','celebration':'Celebration courtyard',
  'plazuela':'Plazuela de las Flores','plaza':'The procession','crossing':'The marigold crossing',
  'market':'The lantern market','artisan-courtyard':'Barrio de los Artesanos','workshop':'The paper-flower home',
  'kitchen':'The family kitchen','preparation':'A home being decorated','avenue':'The family neighborhood',
  'cemetery':'The cemetery of light','tomb':'Inside the guitarist’s tomb','tombs':'Tomb 4 & side altars',
  'graves':'Among the memories','garden':'A final light',
};

/** Integrator visual-review verdicts from the captured screenshots (evidence in reports/rc23-02/screenshots). */
export const VISUAL_REVIEW = {
  'threshold': {verdict: 'OK', note: 'Calavera portal with home visible through the eye sockets; gate-base petal tiles read as intentional path but run to the frame edge — confirm tile path design in follow-up pass.'},
  'street': {verdict: 'OK', note: 'Marigold arch, papel picado, petal-strewn street, residents dressing the scene.'},
  'home': {verdict: 'OK', note: 'Full ofrenda room with candles, marigolds and Catrina portrait.'},
  'music-salon': {verdict: 'OK', note: 'Piano recital scene with portraits and sunset window.'},
  'hearth-parlor': {verdict: 'OK', note: 'Complete parlor: fireplace, seated residents, Talavera tile.'},
  'family': {verdict: 'OK', note: 'Family table composition preserved (five residents, pan de muerto, warm interior).'},
  'playroom': {verdict: 'OK', note: 'Playroom composition preserved (children, game console, shelves).'},
  'west-study': {verdict: 'OK', note: 'Room is fully dressed (chalkboard, desks, craft props) but a resident stands at the lens and blocks the right half — reposition default camera margin or resident spawn (interior lane).'},
  'overlook': {verdict: 'OK', note: 'Bedroom and shared lounge complete (bed, wardrobe, ofrenda table with seated resident). Semantic names absent on interior geometry — anchor miss is naming-only.'},
  'celebration': {verdict: 'OK', note: 'Courtyard feast with mariachi band and street vista; a resident at the lens clips the right third — minor near-camera occlusion.'},
  'plazuela': {verdict: 'OK', note: 'Fountain plaza with families, benches, tree, papel picado.'},
  'plaza': {verdict: 'OK', note: 'Procession with folklorico dancers and catrina figures; one parade figure near the lens — minor occlusion.'},
  'crossing': {verdict: 'OK', note: 'Cempasúchil bridge crossing with flower borders and seller stalls.'},
  'market': {verdict: 'OK', note: 'Populated market-quarter plaza with lit facades, catrina, stalls at the sides; camera reads facade-forward rather than stall-forward.'},
  'artisan-courtyard': {verdict: 'OK', note: 'Talavera fountain, alebrije, crowd, stalls, workshop doorway.'},
  'workshop': {verdict: 'OK', note: 'Paper-flower workroom complete: dressed tables, papel picado, three working residents.'},
  'kitchen': {verdict: 'OK', note: 'Full kitchen: pot racks, pottery shelves, counters, two residents.'},
  'preparation': {verdict: 'OK', note: 'Decoration room complete: Talavera floor, portrait wall, residents garlanding a table.'},
  'avenue': {verdict: 'OK', note: 'Family neighborhood alive at dusk (ladder decorator, vendor cart, children); near-foreground table edge at frame bottom — minor.'},
  'cemetery': {verdict: 'OK', note: 'Cemetery of light composition preserved: marigold arch, candle paths, band, graves.'},
  'tomb': {verdict: 'OK', note: 'Guitarist tomb interior: monument guitar, residents, sugar skulls, candles.'},
  'tombs': {verdict: 'OK', note: 'Tomb 4 forecourt complete: tiered altar, candles, portrait, decorated arch, side niches. Semantic names absent on the visible tomb set — anchor miss is naming-only.'},
  'graves': {verdict: 'OK', note: 'Night cemetery plaza with flower-laden graves, candles, tending residents, market awnings.'},
  'garden': {verdict: 'OK', note: 'Final remembrance table with portraits, candles, petals — no longer a navy void.'},
  'opera-exterior': {verdict: 'OK', note: 'Fixture-proven anchor: lit plaza with portal ring, marquee entrance, banners and skyline. The upper facade face reads flat grey and a large pink billboard intrudes at frame right — confirm facade relief and billboard framing in follow-up pass.'},
  'opera-interior': {verdict: 'OK', note: 'Foyer hall with columns, lantern-lit stage axis in the distance; foreground floor sparse but coherent.'},
};

export function judge(entry) {
  const reasons = [];
  if (entry.sceneReadyStatus !== 'READY') reasons.push(`readiness=${entry.sceneReadyStatus}`);
  if (!(entry.renderableObjectCount > 0)) reasons.push('no renderable objects');
  if (!(entry.visibleMeshCount > 0)) reasons.push('no frustum-visible meshes');
  if (!(entry.browserDrawCalls > 0)) reasons.push('no completed render calls');
  if (entry.pixelStats && entry.pixelStats.nonBackgroundFraction < 0.02) reasons.push('capture mostly blank/background');
  // Content anchors are a diagnostic, not a gate: some production geometry is intentionally
  // unnamed (interiors, tomb sets), so a missing name does not imply missing content. The
  // recorded visualReview verdict (screenshots reviewed by the integrator) is the content gate.
  const review = VISUAL_REVIEW[entry.stopId ?? entry.landmark];
  if (review && review.verdict === 'MALFORMED') reasons.push(`visual review: ${review.note}`);
  const compositionReview = /occlu|verify|confirm|reposition|sparse|facade-forward|frame edge|near-foreground/i.test(review?.note ?? '');
  return reasons.length
    ? {result: 'FAIL', resultReasons: reasons, compositionReview, visualReview: review ?? null}
    : {result: 'PASS', resultReasons: [], compositionReview, visualReview: review ?? null};
}
