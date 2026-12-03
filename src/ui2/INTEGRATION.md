# R35 shell integration hooks

R35 is an isolated shell study. `mountUi2Shell(host, hooks)` in `src/ui2/index.ts` owns its DOM, state, styles, and interaction handlers; it does not import or change the app entry flow. The demo at `/ui2-preview.html` shows the shell in isolation. Keep the existing student names and public credits exactly as they are when integrating this work.

## Host contract

```ts
import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import '@fontsource/source-sans-3/latin-700.css';
import './ui2/shell.css';
import { mountUi2Shell } from './ui2/index.ts';

const shell = mountUi2Shell(hostElement, {
  onModeSelect(mode) { /* academic-tour | free-roam | data-files */ },
  onMenuNavigate(destination) { /* chooser | archive | academic-tour | free-roam */ },
  onArchiveQuery(query, subject) { /* connect to existing archive data */ },
  onArchiveItem(id) { /* open/hand off the existing asset record */ },
  onHudAction(action) { /* movement, guide/music setting, visual quality */ },
  onScreenChange(screen) { /* chooser | archive | loading | hud */ },
});

shell.setLoadingProgress(58, 'Gathering the neighborhood map.');
shell.setHudPlace(1); // zero-based place index
shell.setScreen('hud');
// When the host is removed:
shell.dispose();
```

## Wiring notes for the integrator

- Keep entry routing, mode persistence, application ownership, and world loading in the existing entry flow. R35 does not automatically load the 3D world; its Continue button enters a shell-preview HUD and is a preview affordance only.
- Map `academic-tour` and `free-roam` to the existing experience flows. `data-files` selects the client-side archive in this study; replace its sample records in `src/ui2/shell.ts` with the current archive service and connect the item hook to the existing file viewer/download behavior.
- `onArchiveQuery` fires once for the initial `('', 'All files')` view, then after each search or subject change. The static sample catalog locally filters as a visual fallback. Pass a subject as displayed (for example, `Mathematics` or `All files`).
- HUD actions are typed as `{type: 'previous'|'next'|'guide'|'motion'|'music'|'quality'; value?: boolean|string}`. Handle them in the current navigation, preference, and renderer services. The in-shell guide, motion, and music flags are UI state; they do not start audio or update application preferences by themselves.
- `onMenuNavigate` reports the selected destination after the shell applies its presentation state. `onScreenChange` is a presentation notification, not a replacement for router state.
- Load `shell.css` once and use the local Fraunces and Source Sans 3 Fontsource imports above for the intended typography. If those fonts are not needed in the host app, the serif/sans system fallbacks remain usable. R35 makes no runtime font requests to external hosts.
- Call `dispose()` before removing the host to release document-level keyboard handling. The module clears the host's children on mount/dispose, so provide an empty, dedicated mount element.
- The shell is designed for 1366×768 and 1920×1080, with narrower responsive layouts and reduced-motion support. It makes no assumptions about the 3D renderer or a particular bundler beyond TypeScript ESM resolution.
