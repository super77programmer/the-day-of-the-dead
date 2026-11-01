const KEY = 'dia-memory-v1';
export function readMemory(storage) {
  try { const data=JSON.parse(storage.getItem(KEY) ?? 'null'); return data && typeof data.dedication === 'string' && data.dedication.length <= 120 && typeof data.createdAt === 'string' ? {dedication:data.dedication,createdAt:data.createdAt} : null; } catch {return null;}
}
export function saveMemory(storage, dedication) {
  const memory = {dedication:dedication.trim().slice(0,120) || 'Someone I remember',createdAt:new Date().toISOString()};
  try {storage.setItem(KEY,JSON.stringify(memory));return {memory,saved:true};} catch {return {memory,saved:false};}
}
export function clearMemory(storage) {try {storage.removeItem(KEY);return true;} catch {return false;}}
