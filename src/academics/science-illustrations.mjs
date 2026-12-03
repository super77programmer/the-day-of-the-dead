/** Shared figures for the exhibit and the printable science poster. */
export function jointDiagram(id){
 const artwork={
  hinge:'<path class="joint-bone" d="M28 83H88L138 41"/><path class="joint-ghost" d="M88 83h69"/><path class="joint-arc" d="M149 71q-4-19-16-24m2 12-2-12 12 3"/><circle class="joint-point" cx="88" cy="83" r="8"/>',
  ball:'<path class="joint-socket" d="M66 49a25 25 0 0 0 50 0"/><path class="joint-bone" d="M91 61l23 42"/><path class="joint-ghost" d="M91 60l-26 43m26-43v49"/><circle class="joint-point" cx="91" cy="48" r="12"/><path class="joint-arc" d="M54 90q33 34 78 2m-11 2 11-2-2 11"/>',
  pivot:'<path class="joint-bone" d="M76 28v79m10-78 29 77"/><path class="joint-ghost" d="M86 30l-32 75"/><ellipse class="joint-arc" cx="78" cy="53" rx="37" ry="16"/><path class="joint-arc" d="M112 43l4 10-10-2"/><circle class="joint-point" cx="76" cy="29" r="7"/>',
 }[id];
 return `<svg class="science-diagram" viewBox="0 0 180 125" aria-hidden="true">${artwork}</svg>`;
}

export function muscleDiagram(bend){
 const lower= bend?'M109 84L157 35':'M109 84h70';
 const biceps=bend?'M30 70Q70 36 117 63':'M30 70Q66 54 110 78';
 const triceps=bend?'M30 92Q73 104 109 90':'M30 92Q73 119 112 91';
 return `<svg class="science-diagram" viewBox="0 0 208 130" aria-hidden="true"><path class="joint-bone" d="M28 84h81"/><path class="joint-bone" d="${lower}"/><path class="muscle-biceps" d="${biceps}" stroke-width="${bend?10:4}"/><path class="muscle-triceps" d="${triceps}" stroke-width="${bend?4:10}"/><circle class="joint-point" cx="109" cy="84" r="7"/><text x="27" y="24">Biceps</text><text x="27" y="119">Triceps</text></svg>`;
}

export function preservationDiagram(){
 return `<svg class="science-diagram" viewBox="0 0 410 126" role="img" aria-label="Two loose protein chains compared with two cross-linked protein chains">
  <path class="protein" d="M30 45q33-24 65 0t65 0M30 89q33-24 65 0t65 0M250 45q33-24 65 0t65 0M250 89q33-24 65 0t65 0"/>
  <path class="protein-link" d="M270 35v44m45-34v44m45-34v44"/>
  <path class="joint-arc" d="M182 66h44m-11-7 11 7-11 7"/>
  <text x="22" y="116">Separate protein chains</text><text x="242" y="116">Cross-linked chains</text>
 </svg>`;
}
