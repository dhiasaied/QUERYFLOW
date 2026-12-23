import { useStore } from '../store/useStore.js';
import { PALETTES } from '../lib/palette.js';

export const useColors = () => PALETTES[useStore((s) => s.theme)];
