import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {ball,batchRigid,bouquet,box,cylinder,flower,mesh,sign} from './objects';
import {archFrameGeo,archWallGeo,createArchitectureKit} from './architecture';
import {furnishAfterlife} from './afterlife-craft';
import {pomGeo,pomScatter} from './flora';
import {galleryPendant} from './afterlife-concert.mjs';
import {createSpiritNeighbor} from './spirit-neighbor';
import {createAmbientVillagers} from './ambient-villagers';
import {createAmbientLife} from './ambient-life';

export type DistrictRect={x0:number;x1:number;z0:number;z1:number;name?:string};
export type ResidentRole=
 |'baker'|'florist'|'painter'|'archivist'|'guitarist'|'maskmaker'
 |'musician-violin'|'musician-accordion'|'dancer'
 |'stroll-lantern'|'stroll-basket'|'converse'|'stargazer';

export type SpiritResident={
 id:string;
 name:string;
 role:ResidentRole;
 group:T.Group;
 head:T.Group;
 torso:T.Group;
 arms:T.Group[];
 elbows:T.Group[];
 legs:T.Group[];
 knees:T.Group[];
 homeX:number;
 homeY?:number;
 homeZ:number;
 baseYaw:number;
 patrolAxis?:'x'|'z';
 patrolSpan?:number;
 phase:number;
 shopkeeper?:boolean;
};

const UNDERWORLD_Y=82;
const FLOOR_TOP=UNDERWORLD_Y+0.055;

/**
 * District identity and landmark registry.
 *
 * Everything the walkthrough can stop and look at in the exterior city is declared here first, so the
 * geometry below and `tests/afterlife-district-landmarks.test.mjs` agree on one list: a landmark is a
 * named group, it lives inside its district's footprint, and any footprint it reserves on walkable ground
 * is registered as a solid. Names, characters and coordinates are data — adding a landmark is a data edit.
 */
export type DistrictId='sky-overlook'|'waterfalls'|'spirit-street'|'lantern-court';
export type LandmarkKind=
 |'arch'|'observatory'|'shrine'|'chapel'|'tower'|'gateway'|'arcade'|'statue'|'well'|'pavilion'|'basin'|'inlay'|'fountain'|'lanterns'|'drift';
export type DistrictLandmark={
 id:string;
 district:DistrictId;
 name:string;
 kind:LandmarkKind;
 /** World metres; the group origin sits on the district floor. */
 x:number;
 z:number;
 detail:string;
 /** Ground reserved by the landmark, so a visitor never stands inside its stonework. */
 solids?:{x0:number;x1:number;z0:number;z1:number}[];
};
export type DistrictProfile={
 id:DistrictId;
 name:string;
 englishName:string;
 /** The one-line character a visitor should be able to name after one walk. */
 identity:string;
 accent:string;
 bounds:{x0:number;x1:number;z0:number;z1:number};
 landmarks:readonly DistrictLandmark[];
};

export const afterlifeDistrictProfiles:readonly DistrictProfile[]=[];