import { useMemo } from 'react';
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { lathe, once, slab } from '../lib/geometry.js';
import { ceramics, coffee, glass, metals, plastics, wood } from './materials.js';

/**
 * Every product stands on y = 0 and is about one unit tall.
 * Bodies are lathed from profiles; handles and spouts are tubes along curves.
 */
const tube = (key, points, radius, closed = false) =>
  once(`tube:${key}`, () => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed), 40, radius, 10, closed));

const Part = ({ g, m, children, ...props }) => (
  <mesh geometry={g} material={m} castShadow {...props}>
    {children}
  </mesh>
);

function MokaPot() {
  return (
    <group>
      <Part m={metals.steel} g={lathe('moka-base', [[0, 0], [0.3, 0], [0.33, 0.03], [0.24, 0.38], [0.25, 0.4], [0, 0.4]], 8)} />
      <Part m={metals.brushed} g={lathe('moka-ring', [[0.2, 0.39], [0.27, 0.4], [0.27, 0.47], [0.2, 0.48]], 40)} />
      <Part m={metals.steel} g={lathe('moka-top', [[0, 0.47], [0.22, 0.47], [0.31, 0.86], [0.29, 0.86], [0.2, 0.5]], 8)} />
      <Part m={metals.steel} g={lathe('moka-lid', [[0.31, 0.86], [0.28, 0.9], [0.05, 0.97], [0, 0.97]], 8)} />
      <Part m={plastics.black} g={lathe('moka-knob', [[0, 0.96], [0.035, 0.97], [0.06, 1.03], [0.04, 1.08], [0, 1.09]], 20)} />
      <Part m={plastics.black} g={tube('moka-handle', [[0.27, 0.82, 0], [0.45, 0.84, 0], [0.5, 0.74, 0], [0.45, 0.46, 0]], 0.045)} />
      <Part m={metals.steel} g={once('moka-spout', () => slab(0.16, 0.2, 0.12, 0.05, 0.02))} position={[-0.29, 0.78, 0]} rotation={[0, Math.PI / 2, 0.45]} />
      <Part m={metals.brass} g={once('valve', () => lathe('valve', [[0, 0], [0.035, 0], [0.035, 0.05], [0, 0.06]], 12))} position={[0, 0.24, 0.27]} rotation-x={Math.PI / 2} />
    </group>
  );
}

function Dripper() {
  return (
    <group>
      <Part m={glass} g={lathe('drip-jar', [[0, 0.01], [0.3, 0.01], [0.34, 0.06], [0.33, 0.2], [0.18, 0.4], [0.17, 0.45]])} />
      <Part m={coffee} g={lathe('drip-coffee', [[0, 0.025], [0.29, 0.025], [0.32, 0.07], [0.31, 0.16], [0, 0.16]])} />
      <Part m={wood} g={lathe('drip-collar', [[0.17, 0.4], [0.22, 0.42], [0.22, 0.5], [0.17, 0.52]])} />
      <Part m={ceramics.white} g={lathe('drip-saucer', [[0.12, 0.52], [0.36, 0.52], [0.37, 0.545], [0.13, 0.56]])} />
      <Part m={ceramics.white} g={lathe('drip-cone', [[0.1, 0.54], [0.13, 0.6], [0.39, 0.97], [0.41, 0.98], [0.37, 0.98], [0.1, 0.6]])} />
      <Part m={plastics.paper} g={lathe('drip-paper', [[0.06, 0.6], [0.37, 1.03], [0.36, 1.03], [0.05, 0.6]])} />
      <Part m={ceramics.white} g={tube('drip-handle', [[0.24, 0.8, 0], [0.42, 0.84, 0], [0.48, 0.72, 0], [0.36, 0.6, 0], [0.2, 0.6, 0]], 0.032)} />
    </group>
  );
}

function HandGrinder() {
  return (
    <group>
      <Part m={metals.dark} g={lathe('grind-jar', [[0, 0], [0.2, 0], [0.215, 0.02], [0.215, 0.34], [0.2, 0.35]])} />
      <Part m={wood} g={lathe('grind-grip', [[0.215, 0.35], [0.225, 0.36], [0.225, 0.56], [0.215, 0.57]])} />
      <Part m={metals.dark} g={lathe('grind-body', [[0.21, 0.57], [0.215, 0.58], [0.215, 0.8], [0.2, 0.83], [0.05, 0.85], [0, 0.85]])} />
      <Part m={metals.brass} g={lathe('grind-ring', [[0.216, 0.34], [0.23, 0.345], [0.23, 0.365], [0.216, 0.37]])} />
      <Part m={metals.steel} g={lathe('grind-axle', [[0, 0.84], [0.035, 0.84], [0.035, 0.93], [0, 0.94]], 16)} />
      <Part m={metals.steel} g={tube('grind-arm', [[0, 0.91, 0], [0.18, 0.93, 0], [0.42, 0.97, 0]], 0.022)} />
      <Part m={wood} g={lathe('grind-knob', [[0, 0], [0.05, 0.01], [0.075, 0.08], [0.06, 0.15], [0, 0.17]], 20)} position={[0.42, 0.97, 0]} />
    </group>
  );
}

function Kettle() {
  return (
    <group>
      <Part m={plastics.black} g={lathe('kettle-foot', [[0, 0], [0.36, 0], [0.37, 0.03], [0.34, 0.07], [0, 0.07]])} />
      <Part m={metals.brushed} g={lathe('kettle-body', [[0, 0.07], [0.34, 0.07], [0.35, 0.1], [0.27, 0.5], [0.24, 0.54], [0.12, 0.57], [0, 0.57]])} />
      <Part m={plastics.black} g={lathe('kettle-knob', [[0, 0.56], [0.03, 0.57], [0.03, 0.6], [0.065, 0.63], [0.06, 0.67], [0, 0.68]], 20)} />
      <Part m={metals.brushed} g={tube('kettle-spout', [[-0.3, 0.16, 0], [-0.46, 0.2, 0], [-0.5, 0.4, 0], [-0.5, 0.58, 0], [-0.6, 0.7, 0], [-0.7, 0.68, 0]], 0.032)} />
      <Part m={wood} g={tube('kettle-handle', [[0.24, 0.5, 0], [0.36, 0.72, 0], [0.55, 0.7, 0], [0.56, 0.42, 0], [0.5, 0.24, 0]], 0.04)} />
    </group>
  );
}

function Mug() {
  return (
    <group scale={1.25}>
      <Part m={ceramics.clay} g={lathe('mug-foot', [[0, 0], [0.22, 0], [0.25, 0.03], [0.265, 0.16]])} />
      <Part m={ceramics.cream} g={lathe('mug-body', [[0.265, 0.155], [0.275, 0.3], [0.27, 0.54], [0.26, 0.56], [0.24, 0.54], [0.24, 0.1], [0, 0.08]])} />
      <Part m={coffee} g={lathe('mug-coffee', [[0, 0.46], [0.24, 0.46]])} />
      <Part m={ceramics.cream} g={tube('mug-handle', [[0.25, 0.46, 0], [0.42, 0.47, 0], [0.45, 0.32, 0], [0.38, 0.17, 0], [0.25, 0.17, 0]], 0.036)} />
    </group>
  );
}

function GlassServer() {
  return (
    <group>
      <Part m={glass} g={lathe('server', [[0, 0.01], [0.3, 0.01], [0.36, 0.07], [0.37, 0.24], [0.3, 0.48], [0.2, 0.64], [0.21, 0.78], [0.25, 0.84]])} />
      <Part m={coffee} g={lathe('server-coffee', [[0, 0.025], [0.29, 0.025], [0.345, 0.08], [0.35, 0.24], [0.33, 0.32], [0, 0.32]])} />
      <Part m={metals.steel} g={lathe('server-band', [[0.2, 0.62], [0.215, 0.63], [0.215, 0.7], [0.205, 0.71]])} />
      <Part m={plastics.black} g={tube('server-handle', [[0.21, 0.67, 0], [0.42, 0.7, 0], [0.52, 0.56, 0], [0.5, 0.3, 0], [0.42, 0.2, 0]], 0.035)} />
      <Part m={wood} g={lathe('server-lid', [[0, 0.8], [0.2, 0.8], [0.215, 0.83], [0.2, 0.87], [0, 0.87]])} />
      <Part m={wood} g={lathe('server-knob', [[0, 0.87], [0.04, 0.88], [0.05, 0.94], [0, 0.96]], 20)} />
    </group>
  );
}

function BeanTin() {
  return (
    <group>
      <Part m={plastics.enamel} g={lathe('tin-body', [[0, 0], [0.29, 0], [0.31, 0.02], [0.31, 0.72], [0.29, 0.74]])} />
      <Part m={plastics.paper} g={lathe('tin-label', [[0.312, 0.2], [0.314, 0.2], [0.314, 0.54], [0.312, 0.54]])} />
      <Part m={plastics.coral} g={lathe('tin-stripe', [[0.315, 0.25], [0.317, 0.25], [0.317, 0.3], [0.315, 0.3]])} />
      <Part m={metals.brass} g={lathe('tin-rim', [[0.3, 0.72], [0.325, 0.73], [0.325, 0.77], [0.3, 0.78]])} />
      <Part m={wood} g={lathe('tin-lid', [[0, 0.77], [0.3, 0.77], [0.31, 0.79], [0.3, 0.87], [0, 0.88]])} />
      <Part m={metals.brass} g={lathe('tin-knob', [[0, 0.87], [0.03, 0.88], [0.055, 0.95], [0.03, 1], [0, 1]], 20)} />
    </group>
  );
}

function MilkPitcher() {
  return (
    <group>
      <Part m={metals.steel} g={lathe('pitcher', [[0, 0], [0.29, 0], [0.32, 0.03], [0.33, 0.22], [0.25, 0.5], [0.25, 0.68], [0.29, 0.78], [0.275, 0.78], [0.235, 0.68], [0.23, 0.5], [0, 0.48]])} />
      <Part m={ceramics.white} g={lathe('pitcher-milk', [[0, 0.58], [0.23, 0.58]])} />
      <Part m={metals.steel} g={once('pitcher-lip', () => slab(0.18, 0.2, 0.05, 0.06, 0.015))} position={[-0.29, 0.75, 0]} rotation={[0, Math.PI / 2, 0.7]} />
      <Part m={metals.steel} g={tube('pitcher-handle', [[0.25, 0.66, 0], [0.44, 0.68, 0], [0.5, 0.5, 0], [0.46, 0.26, 0], [0.33, 0.2, 0]], 0.034)} />
    </group>
  );
}

const MODELS = {
  'Moka Pot': [MokaPot, 0.5],
  Dripper: [Dripper, -0.5],
  'Hand Grinder': [HandGrinder, 0.5],
  Kettle: [Kettle, -0.45],
  'Stoneware Mug': [Mug, -0.6],
  'Glass Server': [GlassServer, -0.5],
  'Bean Tin': [BeanTin, 0],
  'Milk Pitcher': [MilkPitcher, -0.6],
};

export default function Product({ name, ...props }) {
  const [Model, turn] = MODELS[name];
  const rotation = useMemo(() => [0, turn, 0], [turn]);
  return (
    <group {...props}>
      <group rotation={rotation}>
        <Model />
      </group>
    </group>
  );
}
