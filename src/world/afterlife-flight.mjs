import {CatmullRomCurve3,Vector3} from 'three';

// Sweeping aerial circuit soaring high above the 10x Grand Opera House celestial dome (peak y=136) and Afterlife quarters.
const points=[[58,98,-97],[58,128,-132],[42,150,-195],[58,154,-274],[106,144,-248],[114,122,-176],[104,104,-130],[88,100,-101],[66,99,-97],[58,98,-97]];
const looks=[[58,83,-104],[58,96,-195],[58,98,-220],[58,96,-215],[68,94,-196],[86,86,-146],[86,83,-122],[76,83,-105],[58,83,-105],[58,83,-104]];
const curve=items=>new CatmullRomCurve3(items.map(v=>new Vector3(...v)),false,'centripetal');
const positionCurve=curve(points),lookCurve=curve(looks);
export const afterlifeFlightDuration=70;
export function afterlifeFlightPose(seconds){
 const progress=Math.max(0,Math.min(1,Number.isFinite(seconds)?seconds/afterlifeFlightDuration:0));
 return {position:positionCurve.getPointAt(progress).toArray(),look:lookCurve.getPointAt(progress).toArray(),progress};
}
