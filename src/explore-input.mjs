const walkingKeys=new Set(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
export function walkingKey(key){const normalized=key.length===1?key.toLowerCase():key;return walkingKeys.has(normalized)?normalized:null;}
/** Combine independent captured pointers so a visitor can turn while walking. */
export function touchMotion(directions){
 const held=new Set(directions);
 return {forward:Number(held.has('forward'))-Number(held.has('back')),turn:Number(held.has('left'))-Number(held.has('right'))};
}
