import * as T from 'three';

/**
 * One lighting language for the whole world.
 *
 * The living town travels from a warm dusk into a cool, candle-lit night; the
 * remembered city keeps a warmer key light and a quieter indigo fill so its
 * marigold and lantern accents read without washing out the plaster and stone.
 * Values live here (rather than inline in the renderer) so the mood can be
 * checked without a WebGL context.
 */
export type LightMood={
  hemiSky:string;
  hemiGround:string;
  hemiIntensity:number;
  sun:string;
  sunIntensity:number;
  fog:string;
};

export const LIVING_DUSK:LightMood={
  hemiSky:'#a9b3d9',
  hemiGround:'#a36b53',
  hemiIntensity:1.18,
  sun:'#ffd9ae',
  sunIntensity:1.38,
  fog:'#2a2350',
};

export const LIVING_NIGHT:LightMood={
  hemiSky:'#7384d8',
  hemiGround:'#6b4658',
  hemiIntensity:1.16,
  sun:'#aec4ff',
  sunIntensity:1.18,
  fog:'#171642',
};

export const AFTERLIFE_LIGHT:LightMood&{background:string}={
  hemiSky:'#8b96d8',
  hemiGround:'#5a3a4a',
  hemiIntensity:1.26,
  sun:'#ead7c3',
  sunIntensity:1.3,
  fog:'#130f28',
  background:'#130f28',
};

/** Slightly lower than the old 1.06 so warm highlights keep their colour. */
export const WORLD_EXPOSURE=1.0;
/** Candle halos gain presence as the town darkens; the remembered city stays gently luminous. */
export const AFTERLIFE_HALO_STRENGTH=1.08;

/** Shop lettering gets a marigold-neon emissive tint without adding a lamp or draw call. */
export function shopSignGlow(text:string):{color:string;intensity:number}|undefined{
  return /(?:PANADER|ATOLE|ZAPATER|MERCADO|CALAVER|PAPEL PICADO|FLORER|TALLER|ARTESAN|CAF[EÉ])/i.test(text)
    ?{color:'#ff8a24',intensity:1.02}:undefined;
}

const duskSky=new T.Color(LIVING_DUSK.hemiSky),duskGround=new T.Color(LIVING_DUSK.hemiGround),duskSun=new T.Color(LIVING_DUSK.sun),duskFog=new T.Color(LIVING_DUSK.fog);
const nightSky=new T.Color(LIVING_NIGHT.hemiSky),nightGround=new T.Color(LIVING_NIGHT.hemiGround),nightSun=new T.Color(LIVING_NIGHT.sun),nightFog=new T.Color(LIVING_NIGHT.fog);

export function clamp01(value:number,fallback=0){
  return Number.isFinite(value)?T.MathUtils.clamp(value,0,1):fallback;
}

/** Dusk at the threshold, full night by the cemetery; NaN and out-of-range input are safe. */
export function livingNightMix(progress:number){
  return T.MathUtils.smoothstep(clamp01(progress),.24,.88);
}

export function livingHaloStrength(mix:number){
  return T.MathUtils.lerp(.82,1.2,clamp01(mix));
}

/**
 * Applies the living-world mood in place and returns the night mix.
 * Fog is optional because the lantern crossing owns the fog colour while it runs.
 */
export function applyLivingMood(
  hemi:T.HemisphereLight,
  sun:T.DirectionalLight,
  fog:T.FogExp2|undefined,
  progress:number,
  musicEnergy=0,
  updateFog=true,
){
  const mix=livingNightMix(progress),music=Number.isFinite(musicEnergy)?Math.max(0,musicEnergy):0;
  hemi.color.copy(duskSky).lerp(nightSky,mix);
  hemi.groundColor.copy(duskGround).lerp(nightGround,mix);
  hemi.intensity=T.MathUtils.lerp(LIVING_DUSK.hemiIntensity,LIVING_NIGHT.hemiIntensity,mix);
  sun.color.copy(duskSun).lerp(nightSun,mix);
  sun.intensity=T.MathUtils.lerp(LIVING_DUSK.sunIntensity,LIVING_NIGHT.sunIntensity,mix)+music*.08;
  if(fog&&updateFog)fog.color.copy(duskFog).lerp(nightFog,mix);
  return mix;
}

/** The afterlife is one timeless blue hour: warm key, cool fill, no day/night swing. */
export function applyAfterlifeMood(hemi:T.HemisphereLight,sun:T.DirectionalLight,fog?:T.FogExp2){
  hemi.color.set(AFTERLIFE_LIGHT.hemiSky);
  hemi.groundColor.set(AFTERLIFE_LIGHT.hemiGround);
  hemi.intensity=AFTERLIFE_LIGHT.hemiIntensity;
  sun.color.set(AFTERLIFE_LIGHT.sun);
  sun.intensity=AFTERLIFE_LIGHT.sunIntensity;
  if(fog)fog.color.set(AFTERLIFE_LIGHT.fog);
}

// ---------------------------------------------------------------------------
// Lane 09 — persistent lighting state (lighting metadata).
//
// A realm's practical lights are resident in its shader for the whole realm
// lifetime: presence is constant and every state change (approach fades, memory
// moments, region moves, quality tiers) rides on intensity and position only.
// Toggling a light's `visible` bumps three.js' lights-state version, which
// recompiles every lit material in the frame the light flips — the "lights
// switch on only after the player arrives" defect this contract forbids.
// ---------------------------------------------------------------------------

/** How fast a shared practical travels to a new post (1/s; ~0.9 s to 95%). */
export const PRACTICAL_GLIDE=3.4;
/** Hard snap when the camera teleports farther than this between updates (m). */
export const PRACTICAL_SNAP_DISTANCE=30;
/**
 * The memorial table light keeps a permanent floor so the remembrance table
 * and the figures around it are lit before anyone arrives; the memory moment
 * brightens it instead of switching it on.
 */
export const MEMORY_LIGHT_BASE=2.4;
/**
 * The guitarist's tomb practicals (task 9: reduce excessive candle exposure
 * while the glow is kept by the emissive flames, halos and light-lane slabs).
 * Baseline was key 18 / fill 13 at decay 1.68, which washed out the coffin,
 * guitar and altar modelling near the chandelier.
 */
export const TOMB_PRACTICAL={key:10.5,fill:7.5,distance:18,decay:1.9} as const;
/**
 * Halo near-field protection: within ~1 m of the lens a flame halo eases down
 * to `floor` strength so close-up candle banks (the tomb chandelier) keep their
 * glow without drowning the detail behind them. Mid- and far-field glow is
 * untouched.
 */
export const HALO_NEAR_PROTECT={floor:.55,start:1.1,end:3.2} as const;
/** Persistent floor for the World of the Dead's single practical, at build time. */
export const AFTERLIFE_PRACTICAL_FLOOR=34;