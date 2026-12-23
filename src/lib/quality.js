/** `dpr` is the ceiling, `sample` the minimum on ordinary screens, `floor` the lowest FrameGuard may go. */
export const TIERS = {
  low: { tier: 'low', dpr: 1, sample: 1, floor: 0.75, shadow: 512 },
  medium: { tier: 'medium', dpr: 1.75, sample: 1.25, floor: 1, shadow: 1024 },
  high: { tier: 'high', dpr: 2, sample: 1.5, floor: 1, shadow: 2048 },
};

/** Picks a starting tier from the hardware. */
export function detectQuality(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  const phone = window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  if (/swiftshader|llvmpipe|software/i.test(name)) return TIERS.low;
  if (phone || /intel|uhd|iris|mali|adreno|radeon\(tm\) graphics/i.test(name)) return TIERS.medium;
  return TIERS.high;
}
