import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, linkSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

export const germanBonusFilename = 'german-bonus-final-d8aad342.mp4';
export const germanBonusBytes = 13_431_219;
export const germanBonusSHA256 = '49a1c2e68a2c7370be2d721d3a1703ba9a910a5f3026be73247799ec3506d8a1';
const hash = value => createHash('sha256').update(value).digest('hex');

/** Match the original MP4 exactly. Git stores it in two connector-sized blobs. */
export function restoreGermanBonus(root) {
  const source = join(root, 'media-source', 'interviews');
  const stem = germanBonusFilename.slice(0, -4);
  const data = Buffer.concat(['part1', 'part2'].map(part => readFileSync(join(source, stem + '.' + part))));
  if (data.length !== germanBonusBytes || hash(data) !== germanBonusSHA256) throw new Error('German bonus film parts do not match the approved MP4');
  const target = join(root, 'public', 'project', 'interviews', germanBonusFilename);
  if (!existsSync(target)) {
    const temporary = target + '.' + randomUUID() + '.tmp';
    writeFileSync(temporary, data, { flag: 'wx' });
    try { linkSync(temporary, target); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
    finally { unlinkSync(temporary); }
  }
  if (hash(readFileSync(target)) !== germanBonusSHA256) throw new Error('Generated German bonus film differs from its source parts');
  return target;
}
