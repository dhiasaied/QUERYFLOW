import { useMemo } from 'react';
import { Color, ShaderMaterial } from 'three';
import { useColors } from './theme.js';
import { MONO, usePainted, write } from '../lib/textures.js';

/** Blueprint paper: analytic, anti-aliased grid lines that fade out, so there is no texture to shimmer. */
function useGrid(color) {
  return useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uColor: { value: new Color(color) } },
        vertexShader: /* glsl */ `
          varying vec2 vWorld;
          void main() {
            vec4 p = modelMatrix * vec4(position, 1.0);
            vWorld = p.xz;
            gl_Position = projectionMatrix * viewMatrix * p;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying vec2 vWorld;
          float lines(vec2 p, float size, float width) {
            vec2 q = p / size;
            vec2 d = fwidth(q);
            vec2 g = abs(fract(q - 0.5) - 0.5) / d;
            float fade = 1.0 - smoothstep(0.25, 0.7, max(d.x, d.y));
            return (1.0 - min(min(g.x, g.y) / width, 1.0)) * fade;
          }
          void main() {
            float a = max(lines(vWorld, 0.8, 1.0) * 0.34, lines(vWorld, 4.0, 1.4) * 0.75);
            a *= 1.0 - smoothstep(12.0, 30.0, length(vWorld));
            gl_FragColor = vec4(uColor, a);
            #include <colorspace_fragment>
          }`,
      }),
    [color],
  );
}

/** Dashed area with a printed label, like the zones on a drawing. */
function Zone({ x, z, w, d, label, colors }) {
  const map = usePainted(
    w,
    d,
    (ctx) => {
      ctx.strokeStyle = colors.zone;
      ctx.lineWidth = 0.035;
      ctx.setLineDash([0.16, 0.12]);
      ctx.beginPath();
      ctx.roundRect(0.05, 0.05, w - 0.1, d - 0.1, 0.4);
      ctx.stroke();
      write(ctx, label.split('').join('\u200a'), 0.4, d - 0.42, { size: 0.3, weight: 700, family: MONO, color: colors.muted });
    },
    [label, colors],
    64,
  );
  return (
    <mesh position={[x, 0.012, z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export default function Ground({ layout }) {
  const colors = useColors();
  const grid = useGrid(colors.grid);
  const { left, tablesWidth, backEdge, frontEdge, frontZ, result, app } = layout;
  const pad = 0.7;
  const tablesDepth = frontEdge - backEdge + 1.1;
  const resultDepth = frontZ - frontEdge + 0.2;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={grid}>
        <planeGeometry args={[80, 80]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.006} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial color={colors.ink === '#ffffff' ? '#000' : '#0b1830'} opacity={colors.shadow} />
      </mesh>
      <Zone x={left + tablesWidth / 2} z={(backEdge + frontEdge) / 2 + 0.25} w={tablesWidth + pad} d={tablesDepth} label="DATABASE" colors={colors} />
      <Zone x={result.position.x} z={frontEdge + 1.35 + resultDepth / 2} w={result.w + pad} d={resultDepth} label="QUERY RESULT" colors={colors} />
      <Zone x={app.position.x} z={1.7} w={app.w + pad} d={7.4} label="PAGE" colors={colors} />
    </group>
  );
}
