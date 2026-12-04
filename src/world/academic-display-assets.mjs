/**
 * Group 2 assets carried by the physical Academic Tour displays.
 * Each PDF preview is a raster of page one from its checked-in source PDF;
 * source links remain available from the Notes & PDFs control.
 */
export const academicDisplayAssets = Object.freeze([
  { id: 'story', kind: 'image', path: '/academics/story-empty-frame.jpg', preview: '/academics/story-empty-frame.jpg', label: 'Story illustration', alt: 'The empty frame on the family ofrenda' },
  { id: 'math', kind: 'pdf', role: 'route-graph', path: '/project/route-graph.pdf', preview: '/project/previews/lane-12-route-graph.png', label: 'Task Sheet 2 six-function route graph', alt: 'The six-function route chart with labelled joins, endpoints and vertices' },
  { id: 'culture', kind: 'image', path: '/academics/pamphlet-page-1.jpg', preview: '/academics/pamphlet-page-1.jpg', label: 'Group invitation brochure', alt: 'The Class 10E Group 2 invitation brochure' },
  { id: 'chemistry', kind: 'pdf', role: 'poster', path: '/project/science-poster.pdf', preview: '/project/previews/lane-12-science-poster.png', label: 'Group science poster', alt: 'The Group 2 science poster about 18 labelled skeletal parts, joints, muscles and professional preservation science' },
  { id: 'rhetoric', kind: 'pdf', path: '/project/video-script.pdf', preview: '/project/previews/lane-12-video-script.png', label: 'Group presentation script', alt: 'The Group 2 presentation script and storyboard' },
  { id: 'design', kind: 'image', role: 'game-disc', path: '/project/game-disc.png', preview: '/project/game-disc.png', label: 'Finished Group 2 game disc', alt: 'The printed Group 2 game disc artwork' },
  { id: 'production', kind: 'image', path: '/project/interviews/fr.jpg', preview: '/project/interviews/fr.jpg', label: 'French interview film artwork', alt: 'Artwork for the captioned French interview' },
  { id: 'anatomy', kind: 'pdf', role: 'poster', path: '/project/science-poster.pdf', preview: '/project/previews/lane-12-science-poster.png', label: 'Group science poster', alt: 'The Group 2 science poster about 18 labelled skeletal parts, joints, muscles and professional preservation science' },
  { id: 'reflection', kind: 'pdf', path: '/project/reflection.pdf', preview: '/project/previews/lane-12-reflection.png', label: 'Reflection worksheet', alt: 'The project reflection worksheet and rehearsal notes' },
]);

export const academicDisplayAssetById = Object.freeze(
  Object.fromEntries(academicDisplayAssets.map(asset => [asset.id, asset])),
);

export const academicRouteGraphs = Object.freeze(
  academicDisplayAssets.filter(asset => asset.role === 'route-graph'),
);

export const academicWindowCharts = Object.freeze(
  academicDisplayAssets.filter(asset => asset.role === 'window-chart'),
);

export const academicPosters = Object.freeze(
  academicDisplayAssets.filter(asset => asset.role === 'poster'),
);
