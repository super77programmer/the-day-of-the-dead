import { runLane14Audit } from '../../tests/remaster/lane-14/lane14-audit.mjs';
import { writeFile, mkdir } from 'node:fs/promises';

const COMMIT='bd44c85';

function mdTable(report){
  const lines=[];
  lines.push('# Lane 14 — Furniture and props library audit');
  lines.push('');
  lines.push(`- **Lane:** 14 — Furniture and props library`);
  lines.push(`- **Commit:** ${report.commit}`);
  lines.push(`- **Seed:** ${report.seed} (deterministic procedural generation)`);
  lines.push(`- **Quality tier:** ${report.tier}`);
  lines.push(`- **Generated:** ${report.generatedAt}`);
  lines.push(`- **Library:** ${report.library}`);
  lines.push(`- **Catalogue items:** ${report.catalogueItems}`);
  lines.push('');
  lines.push(`## Summary`);
  lines.push(`- Total assets audited: ${report.summary.total}`);
  lines.push(`- Pass: ${report.summary.pass}`);
  lines.push(`- Warn (spec/budget/grounding notes): ${report.summary.warn}`);
  lines.push(`- Fail: ${report.summary.fail}`);
  lines.push('');
  lines.push('## Defect table');
  lines.push('');
  lines.push('| Asset | Semantic class | Dimensions (w×h×d, m) | Triangles (budget) | Grounded | Finite | Deterministic | Materials | Within spec | Notes |');
  lines.push('|---|---|---|---|---|---|---|---|---|---|');
  for(const it of report.items){
    lines.push(`| \`${it.id}\` | ${it.semantic} | ${it.dimensions.w}×${it.dimensions.h}×${it.dimensions.d} | ${it.triangleCount} (${it.triBudget}) | ${it.grounded?'yes':'no'} | ${it.finite?'yes':'no'} | ${it.deterministic?'yes':'no'} | ${it.materials.map(m=>m.type+(m.hasVertexColors?' vc':'')+(m.hasMap?' map':'')).join('; ')||'none'} | ${it.withinSpec?'yes':'no'} | ${it.notes.join('; ')||'—'} |`);
  }
  lines.push('');
  lines.push('## Per-asset detail');
  lines.push('');
  for(const it of report.items){
    lines.push(`### \`${it.id}\` — ${it.groupName}`);
    lines.push(`- Local bounds min: (${it.localBounds.min.x}, ${it.localBounds.min.y}, ${it.localBounds.min.z}) max: (${it.localBounds.max.x}, ${it.localBounds.max.y}, ${it.localBounds.max.z})`);
    lines.push(`- Min Y (floor contact): ${it.minY}m — grounded: ${it.grounded}`);
    lines.push(`- Meshes: ${it.meshCount}, triangles: ${it.triangleCount} (budget ${it.triBudget})`);
    lines.push(`- Deterministic: ${it.deterministic}, finite: ${it.finite}`);
    lines.push(`- Materials: ${it.materials.length?it.materials.map(m=>`${m.type}${m.hasVertexColors?' vc':''}${m.hasMap?' map':''}`).join('; '):'none'}`);
    lines.push(`- Within spec: ${it.withinSpec}`);
    if(it.notes.length)lines.push(`- Notes: ${it.notes.join('; ')}`);
    lines.push('');
  }
  lines.push('> Headless validation only. Visual approval (VISUAL_PASS) requires browser verification and is not claimed here.');
  return lines.join('\n');
}

async function main(){
  const report=await runLane14Audit({seed:7283,tier:'high'});
  await mkdir('reports/remaster',{recursive:true});
  await writeFile('reports/remaster/lane-14.json',JSON.stringify(report,null,2));
  await writeFile('reports/remaster/lane-14.md',mdTable(report));
  console.log(JSON.stringify(report.summary,null,2));
  console.log('\nLane 14 report written to reports/remaster/lane-14.json and reports/remaster/lane-14.md');
  if(report.summary.fail>0)process.exit(1);
}

main().catch(e=>{console.error(e);process.exit(1);});
