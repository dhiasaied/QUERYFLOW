import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color } from 'three';
import { lathe } from '../lib/geometry.js';
import { flow } from '../lib/director.js';
import { useColors } from './theme.js';
import { metals, plastics } from './materials.js';

const DISCS = [0.12, 1.22, 2.32, 3.42];
export const STATION_TOP = 4.62;

/** The database engine: four enamelled drums that light up while rows are being read. */
export default function Station({ layout }) {
  const colors = useColors();
  const lights = useRef([]);
  useFrame(({ clock }) => {
    const reading = flow.scan > 0 && flow.scan < 1;
    lights.current.forEach((m, i) => {
      const wave = reading ? 0.6 + 0.6 * Math.sin(clock.elapsedTime * 14 - i * 1.4) : 0.35;
      m.emissiveIntensity = 0.4 + wave * 1.6;
    });
  });
  return (
    <group position={layout.station}>
      {DISCS.map((y, i) => (
        <group key={y} position-y={y}>
          <mesh castShadow receiveShadow material={plastics.enamel} geometry={lathe('drum', [[0, 0], [1.28, 0], [1.36, 0.06], [1.36, 0.88], [1.28, 0.96], [0, 0.96]], 56)} />
          <mesh position-y={0.96} material={metals.brass} geometry={lathe('drum-gap', [[1.18, 0], [1.2, 0.02], [1.2, 0.12], [1.18, 0.14]], 56)} />
          <mesh position-y={0.42} geometry={lathe('drum-light', [[1.362, 0], [1.375, 0.02], [1.375, 0.1], [1.362, 0.12]], 56)}>
            <meshStandardMaterial ref={(m) => m && (lights.current[i] = m)} color={colors.coral} emissive={new Color(colors.coral)} emissiveIntensity={1} />
          </mesh>
        </group>
      ))}
      <mesh position-y={4.38} castShadow material={metals.brass} geometry={lathe('port', [[0.62, 0], [0.62, 0.08], [0.46, 0.14], [0.46, 0.34], [0.36, 0.34], [0.36, 0]], 40)} />
    </group>
  );
}
