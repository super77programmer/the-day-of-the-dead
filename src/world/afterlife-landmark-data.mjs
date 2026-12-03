/** Exterior-only profiles for INT/L10/L17 consumers; coordinates are root/world XZ. */
export const afterlifeDistrictProfiles=[
 {id:'lantern-court',name:'Patio de los Faroles',englishName:'Lantern Court',identity:'A quiet, open-air court reached from the eastern artisan arcade.',accent:'#ffd37a',bounds:{x0:105.5,x1:117,z0:-130.5,z1:-114}},
 {id:'sky-overlook',name:'El Mirador',englishName:'Sky Overlook',identity:'A west-facing balcony for reading the city beneath the night sky.',accent:'#48e5d5',bounds:{x0:33.5,x1:49.5,z0:-108.5,z1:-92.5}},
 {id:'spirit-street',name:'Calle de los Espíritus',englishName:'Spirit Street',identity:'A stepped artisan avenue where six open workshops face shared paving.',accent:'#ff9b62',bounds:{x0:68,x1:106.6,z0:-164,z1:-96}},
 {id:'waterfalls',name:'Mirador de las Cascadas',englishName:'Waterfall Lookout',identity:'A sheltered stone terrace with marigold water descending from the high rim.',accent:'#bd86ff',bounds:{x0:18.5,x1:34.5,z0:-152.5,z1:-133.5}},
];

const entries=[
 ['lantern-court','lantern-east-marker','Eastern gateway marker','A low marigold marker sits beside the opened eastern threshold.', 'threshold',115.95,-124.95],
 ['lantern-court','lantern-rain-bell','Rain bell','A small bell marks the court edge without narrowing the central approach.','marker',115.95,-123.25],
 ['lantern-court','lantern-memory-stone','Memory stone','A compact stone post identifies the quiet court on the eastern ridge.','marker',115.95,-121.75],
 ['lantern-court','lantern-waystone','Wayfinding stone','A final low marker points back toward the artisan arcade.','marker',115.95,-120.05],
 ['sky-overlook','mirador-west-pier','West parapet pier','A carved pier reinforces the open western edge of the overlook.','parapet',34.05,-104],
 ['sky-overlook','mirador-north-pier','North parapet pier','A capped pier marks the north return of the viewing terrace.','boundary',39,-107.75],
 ['sky-overlook','mirador-south-pier','South parapet pier','A matching pier frames the southern end of the overlook.','boundary',39,-93.25],
 ['sky-overlook','mirador-east-return','East bridge return','A compact return post signals the bridge back to the arrival terrace.','bridge',43.95,-96.5],
 ['spirit-street','spirit-west-south-post','South west street post','A stone post terminates the western rail before the south court.','boundary',70.15,-103],
 ['spirit-street','spirit-west-north-post','North west street post','A stone post marks the upper end of the west rail.','streetpost',70.15,-161],
 ['spirit-street','spirit-east-post','East artisan parapet post','A stone post frames the artisan skyline beyond the shop row.','parapet',106.35,-150],
 ['spirit-street','spirit-south-post','South court parapet post','A capped post marks the south-east terrace edge.','termination',104,-107.45],
 ['waterfalls','cascade-west-lower-post','Lower cascade post','A carved marker anchors the west parapet by the lower falls.','parapet',19.05,-149],
 ['waterfalls','cascade-west-upper-post','Upper cascade post','A matching marker gives the waterfall terrace a readable edge.','terrace',19.05,-137],
 ['waterfalls','cascade-east-lower-post','East lower cascade post','A stone marker frames the east side of the marigold cascade.','cascade',33.95,-149],
 ['waterfalls','cascade-east-upper-post','East upper cascade post','A capped stone post completes the cascade terrace boundary.','boundary',33.95,-137],
];
const byId=new Map(afterlifeDistrictProfiles.map(profile=>[profile.id,profile]));
export const afterlifeDistrictLandmarks=entries.map(([district,id,name,detail,kind,x,z])=>({
 id,district,name,detail,kind,x,z,
 solids:[{x0:x-.28,x1:x+.28,z0:z-.28,z1:z+.28,name:`${id} footprint`}],
}));
export const LANE16_LANDMARKS_BY_DISTRICT=Object.fromEntries(afterlifeDistrictProfiles.map(profile=>[
 profile.id,afterlifeDistrictLandmarks.filter(item=>item.district===profile.id),
]));
for(const profile of afterlifeDistrictProfiles)profile.landmarks=LANE16_LANDMARKS_BY_DISTRICT[profile.id];
