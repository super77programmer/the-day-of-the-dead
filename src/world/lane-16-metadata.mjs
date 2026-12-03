export const LANE16_ROUTE_LINKS=[
 {id:'mirador-to-terrace',from:[43.4,-104],to:[54.5,-103.8],width:2.4},
 {id:'opera-to-cascades',from:[27,-134],to:[27,-133.4],width:2.2},
 {id:'opera-east-gateway',from:[68.2,-119.4],to:[70,-119.4],width:2.2},
 {id:'spirit-street-main',from:[72,-148],to:[90.5,-148],width:2.2},
 {id:'artisan-east-arcade',from:[90.5,-157],to:[90.5,-111],width:2.0},
 {id:'artisan-street-to-lantern-court',from:[106.5,-122.5],to:[111.5,-122.5],width:2.0},
];
export const LANE16_SHOP_ACTIVITY=[
 {id:'customs',role:'archivist',entranceWidth:5.2,door:[81.5,-107.5],approach:[81.5,-108.0],activity:[81.5,-99.25]},
 {id:'bakery',role:'baker',entranceWidth:5.2,door:[93.5,-115],approach:[92.8,-115],activity:[102.75,-115]},
 {id:'flower-shop',role:'florist',entranceWidth:5.2,door:[93.5,-130],approach:[92.8,-130],activity:[102.75,-130]},
 {id:'alebrije-gallery',role:'painter',entranceWidth:5.2,door:[93.5,-145],approach:[92.8,-145],activity:[102.75,-145]},
 {id:'cafe',role:'guitarist',entranceWidth:5.2,door:[79.5,-152.5],approach:[79.5,-152.0],activity:[79.5,-160.65]},
 {id:'workshop',role:'maskmaker',entranceWidth:5.2,door:[93.5,-157.8],approach:[92.8,-157.8],activity:[102.75,-157.8]},
];
export const LANE16_GEOMETRY_BUDGET={
 exteriorDrawsHigh:236,
 lane16AddedStaticDraws:18,
 notes:'Estimated from the existing afterlife exterior builder plus 18 batched draws (terrain 1, pavement 4, backdrop buildings 9, landmarks 4); actors, particles and interiors excluded.'
};
export const LANE16_DISTRICTS=[
 {id:'Calle de las Flores / Calavera Gate',previous:'Pillar lower fields lacked a continuous floral cadence at pedestrian eye level.',replacement:'Added paired street-level marigold reliefs below the skull medallions; sculpted open-span cantera gate and clear road aperture remain unchanged.',geometry:'Instanced into the existing bloom batch; no new draw call.'},
 {id:'Grand Opera exterior',previous:'Interiors and ticket marquee read as isolated giant box; long side walls lacked scale cues.',replacement:'Grounded wall plinths, repeated engaged pilasters, gold cornice, stepped corner towers and raised entrance crown.',geometry:'4 batched static draws (included in lane addition).'},
 {id:'Calle de los Espíritus',previous:'Disconnected paving patches, flat repeated street edge.',replacement:'Continuous pedestrian shoulders, low curbs and centered connected plaza boulevard.',geometry:'4 batched pavement draws.'},
 {id:'Florería entrance',previous:'Generic shop arch repeated across the artisan row.',replacement:'Dedicated pilaster portal, carved banding, flower-pot capitals and marigold crest; 5.2 m clear door.',geometry:'Merged into static shop district.'},
 {id:'Lantern Court district link',previous:'East parapet sealed off the published Lantern Court destination.',replacement:'A 14 m parapet opening, a 2.2 m threshold through the shop-end alley and a flush courtyard floor connect Calle de los Espíritus to Patio de los Faroles.',geometry:'Merged into the existing district-floor batch.'},
 {id:'Artisan quarter fringe',previous:'Exposed edge/parapet with no surrounding urban silhouette.',replacement:'Four varied plaster houses with stepped, gabled, lantern and tiled roof profiles, set beyond the Lantern Court approach.',geometry:'9 batched static draws.'},
 {id:'Island terrain',previous:'Floating architecture over ungrounded void.',replacement:'Continuous broad basalt landform with level city shelf and sloped, terraced outer escarpments.',geometry:'1 vertex-colored static draw.'},
];
