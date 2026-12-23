import { useStore } from '../store/useStore.js';
import { flow, settle } from './director.js';
import { rig } from './rig.js';

/** Development only: `__queryflow` in the console drives the scene by hand. */
window.__queryflow = { useStore, flow, rig, settle };
