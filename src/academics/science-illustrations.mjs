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

export function preservationMaterialsDiagram(){
 return `<svg class="science-diagram preservation-materials" viewBox="0 0 780 150" role="img" aria-label="Illustrated examples of preservative, antimicrobial and moisture-regulating material roles">
  <g class="preservation-tile" transform="translate(4 5)"><rect width="246" height="138" rx="12"/>
   <g class="preservation-icon" transform="translate(30 35)"><rect x="-9" y="-10" width="18" height="28" rx="4"/><path d="M-5 -15h10v6H-5zM-5 4h10"/></g>
   <text class="preservation-title" x="55" y="32">Preservatives</text><text x="55" y="55">Some formulations change</text><text x="55" y="73">tissue proteins. Examples</text><text x="55" y="91">require specialist controls.</text>
  </g>
  <g class="preservation-tile" transform="translate(267 5)"><rect width="246" height="138" rx="12"/>
   <g class="preservation-icon" transform="translate(30 35)"><path d="M0 -18 15 -10 12 7 0 18 -12 7 -15 -10z"/><path d="m-6 0 4 5 9 -11"/></g>
   <text class="preservation-title" x="55" y="32">Antimicrobials</text><text x="55" y="55">Help limit microbial growth.</text><text x="55" y="73">Formulations and roles can</text><text x="55" y="91">vary between professionals.</text>
  </g>
  <g class="preservation-tile" transform="translate(530 5)"><rect width="246" height="138" rx="12"/>
   <g class="preservation-icon" transform="translate(30 35)"><path d="M0 -19 C-5 -9 -14 0 -13 8 A13 13 0 0 0 13 8 C14 0 5 -9 0 -19Z"/><path d="M-6 8a6 6 0 0 0 9 4"/></g>
   <text class="preservation-title" x="55" y="32">Moisture control</text><text x="55" y="55">Some materials help manage</text><text x="55" y="73">changes in tissue moisture.</text><text x="55" y="91">This is a science overview.</text>
  </g>
 </svg>`;
}

export function preservationStepsDiagram(){
 return `<svg class="science-diagram preservation-steps" viewBox="0 0 1000 160" role="img" aria-label="Four illustrated high-level steps: assess and plan, prepare safely, specialist preservation, and respectful review">
  <g class="preservation-tile" transform="translate(4 5)"><rect width="237" height="148" rx="12"/>
   <g class="preservation-icon" transform="translate(34 38)"><rect x="-13" y="-18" width="26" height="35" rx="4"/><path d="M-6 -21h12v7H-6zM-7 -5h14M-7 2h14M-7 9h10"/></g>
   <text class="preservation-title" x="63" y="34">Assess and plan</text><text x="63" y="58">Trained professionals</text><text x="63" y="77">assess needs and plan</text><text x="63" y="96">appropriate care.</text>
  </g>
  <g class="preservation-tile" transform="translate(253 5)"><rect width="237" height="148" rx="12"/>
   <g class="preservation-icon" transform="translate(34 38)"><path d="M0 -20 16 -12 12 8 0 20 -12 8 -16 -12z"/><path d="m-7 0 5 6 10 -13"/></g>
   <text class="preservation-title" x="63" y="34">Prepare safely</text><text x="63" y="58">The setting and</text><text x="63" y="77">safeguards are prepared</text><text x="63" y="96">by trained staff.</text>
  </g>
  <g class="preservation-tile" transform="translate(502 5)"><rect width="237" height="148" rx="12"/>
   <g class="preservation-icon" transform="translate(34 38)"><rect x="-12" y="-12" width="24" height="31" rx="5"/><path d="M-6 -18h12v7H-6zM-6 1h12"/></g>
   <text class="preservation-title" x="63" y="34">Specialist care</text><text x="63" y="58">Qualified professionals</text><text x="63" y="77">follow regulated care</text><text x="63" y="96">and safety standards.</text>
  </g>
  <g class="preservation-tile" transform="translate(751 5)"><rect width="237" height="148" rx="12"/>
   <g class="preservation-icon" transform="translate(34 38)"><circle r="18"/><path d="m-9 0 6 7 13 -16"/></g>
   <text class="preservation-title" x="63" y="34">Review respectfully</text><text x="63" y="58">Professionals review</text><text x="63" y="77">the result and arrange</text><text x="63" y="96">respectful final care.</text>
  </g>
 </svg>`;
}
