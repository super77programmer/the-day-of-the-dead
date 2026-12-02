import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './game.css';
import { mountDriveGame } from './game';

const root = document.getElementById('mathsdrive-app');
if (root) mountDriveGame(root);
