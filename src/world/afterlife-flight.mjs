import {CatmullRomCurve3,Vector3} from 'three';

// A gentle aerial circuit of the areas that actually contain people and activities.
const points=[[58,93,-97],[58,96,-112],[56,97,-127],[67,98,-139],[83,98,-150],[96,97,-136],[94,97,-114],[83,100,-101],[65,98,-97],[58,93,-97]];
const looks=[[58,83,-104],[58,83,-126],[58,83,-132],[76,83,-138],[86,83,-147],[86,83,-130],[86,83,-110],[76,83,-105],[58,83,-105],[58,83,-104]];
const curve=items=>new CatmullRomCurve3(items.map(v=>new Vector3(...v)),false,'centripetal');
const positionCurve=curve(points),lookCurve=curve(looks);
export const afterlifeFlightDuration=70;
export function afterlifeFlightPose(seconds){
 const progress=Math.max(0,Math.min(1,Number.isFinite(seconds)?seconds/afterlifeFlightDuration:0));
 return {position:positionCurve.getPointAt(progress).toArray(),look:lookCurve.getPointAt(progress).toArray(),progress};
}
