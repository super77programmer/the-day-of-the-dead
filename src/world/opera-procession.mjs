import {concertPosition} from './afterlife-concert.mjs';
/**
 * The lantern procession: the route the named recipient walks, with the visitor behind, from the
 * Arrival Terrace to the reserved seats in the Gran Teatro.
 *
 * It replaces a 16 m straight walk from the terrace into the opera door. The procession now leaves the
 * terrace by the "Calle de los Espíritus" arch, walks the north side of the cross street towards the
 * bell tower past the street band, rounds the marigold roundel where the cross street meets the
 * avenue, and comes back along the south side. It re-enters the terrace south of the welcome altar,
 * with the lit front of the theatre ahead, and goes in by the north door and down the central aisle.
 *
 * Every point is [x,z] on floor the runtime lets a visitor stand on; tests/opera-procession.test.mjs
 * walks the whole line against the movement rules and the drawn scene. It is a single polyline so
 * that the recipient and the visitor behind her are, by construction, on the same checked ground.
 */
export const processionWaypoints=[
 [58,-103.2],            // beside the welcome altar, where the lantern is handed over
 [60.6,-102.7],[63.4,-103.2],[66.5,-104.4], // east across the terrace, north of the altar
 [70.45,-104.6],         // through the arch, north half of the opening
 [77,-104.7],[82.6,-104.6], // the cross street: Cantina to the right, bell tower ahead
 [84.3,-104.6],[85.3,-104.95],[85.65,-105.65],[85.3,-106.35],[84.3,-106.7], // round the roundel at the avenue
 [82.6,-106.7],[77,-106.6],
 [70.45,-106.6],         // back through the arch, south half
 [66.4,-107.4],[63.9,-108.9],[61.4,-110.9],[59.3,-112.6], // across the terrace, south of the altar
 [58,-113.7],            // on the axis of the theatre door
 [58,-114.5],            // threshold
 [58,concertPosition[2]],// down the aisle to the reserved row
 [56.2,concertPosition[2]], // the reserved seat, beside the visitor's
];
const lengths=[0];
for(let i=1;i<processionWaypoints.length;i++){const a=processionWaypoints[i-1],b=processionWaypoints[i];lengths.push(lengths[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
/** Length of the whole walk in metres. */
export const processionLength=lengths[lengths.length-1];
/** An unhurried walking pace while carrying a lantern, in m/s. */
export const processionSpeed=1.3;
/** Time the walk takes at that pace; the escort clock uses this, so the route sets its own duration. */
export const processionSeconds=Math.round(processionLength/processionSpeed);
const mark=index=>lengths[index]/processionLength;
/** Progress (0..1) at which each part of the walk begins. */
export const processionMarks={arch:mark(4),roundel:mark(9),archReturn:mark(14),axis:mark(19),door:mark(20),row:mark(21)};
/** Point at `distance` metres along the route. */
export function processionPoint(distance){
 // Before the start the line runs back north across the terrace: that is where the visitor stands,
 // a few steps from the recipient, when the lantern is handed over.
 if(distance<0)return [processionWaypoints[0][0],processionWaypoints[0][1]-Math.max(distance,-4)*.94];
 const d=Math.min(processionLength,distance);
 let i=1;while(i<lengths.length-1&&lengths[i]<d)i++;
 const a=processionWaypoints[i-1],b=processionWaypoints[i],span=lengths[i]-lengths[i-1],t=span?(d-lengths[i-1])/span:0;
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}
/**
 * Where the recipient is at `progress` (0..1) and which way she faces. Pace is constant except for a
 * short ease at each end. Heading is taken across 1.2 m of path, so corners turn rather than snap.
 */
export function processionPose(progress){
 const p=Math.max(0,Math.min(1,progress)),edge=.035;
 // Constant speed with eased ends: integral of a trapezoid speed profile, normalised to 0..1.
 const eased=p<edge?p*p/(2*edge):p>1-edge?(1-edge)-((1-p)*(1-p))/(2*edge):p-edge/2;
 const d=Math.max(0,Math.min(1,eased/(1-edge)))*processionLength;
 const [x,z]=processionPoint(d),behind=processionPoint(d-.6),ahead=processionPoint(d+.6);
 const dx=ahead[0]-behind[0],dz=ahead[1]-behind[1];
 // In the last metre she turns from the aisle to face the stage (south, yaw pi) before sitting.
 const settle=Math.max(0,Math.min(1,(d-(processionLength-1.2))/1.2)),walkYaw=Math.atan2(dx,dz);
 let delta=Math.PI-walkYaw;delta=Math.atan2(Math.sin(delta),Math.cos(delta));
 const stage=p<processionMarks.arch?'terrace':p<processionMarks.door?'promenade':'concert';
 return {x,z,distance:d,yaw:walkYaw+delta*settle*settle*(3-2*settle),stage,arrived:p>=.995};
}
/**
 * Where the visitor walks while following: the same line, `gap` metres behind the recipient, looking
 * at her and the lantern. Over the last stretch the view settles into the visitor's own seat.
 */
export const processionFollowGap=3.2;
export function processionFollowPose(progress,eye=83.75,stageLook=[58,84.5,-133.5]){
 const lead=processionPose(progress),smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
 // The visitor's seat is on the route itself: the aisle end of the reserved row, 1.8 m short of the
 // recipient's seat. So the visitor never leaves the line; the gap simply closes over the last 8 m.
 const seatGap=Math.hypot(concertPosition[0]-56.2,0),closing=smooth((lead.distance-(processionLength-8))/8);
 const [x,z]=processionPoint(lead.distance-(processionFollowGap-(processionFollowGap-seatGap)*closing));
 const sit=smooth((lead.distance-(processionLength-2.4))/2.4),look=[lead.x,eye-.25,lead.z];
 return {position:[x,eye+(concertPosition[1]-eye)*sit,z],look:look.map((v,i)=>v+(stageLook[i]-v)*sit)};
}
