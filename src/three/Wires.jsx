import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, CubicBezierCurve3, Quaternion, TubeGeometry, Vector3 } from 'three';
import { Html } from '@react-three/drei';
import { lathe } from '../lib/geometry.js';
import { toWorld } from '../lib/layout.js';
import { flow } from '../lib/director.js';
import { useStore } from '../store/useStore.js';
import { labels } from './labels.js';
import { STATION_TOP } from './Station.jsx';
import { coffee, glass, metals, plastics } from './materials.js';

const UP = new Vector3(0, 1, 0);
const COLLAR = [[0.33, -0.09], [0.4, -0.07], [0.4, 0.07], [0.33, 0.09]];

function useTubes(layout) {
  return useMemo(() => {
    const { app, station, result } = layout;
    const out = toWorld(app, 0, app.h / 2 - 0.4, -0.45, new Vector3());
    const top = station.clone().setY(STATION_TOP);
    const ask = new CubicBezierCurve3(out, out.clone().add(new Vector3(0, 3.6, -2.4)), top.clone().add(new Vector3(1.5, 3.4, 0)), top);
    const from = toWorld(result, result.w / 2 - 0.1, -0.6, -0.32, new Vector3());
    const to = toWorld(app, -0.9, -app.h / 2 + 0.3, -0.5, new Vector3());
    const answer = new CatmullRomCurve3([from, new Vector3(from.x + 0.9, from.y - 0.05, from.z), new Vector3(to.x - 0.7, 0.5, from.z - 0.7), new Vector3(to.x + 0.1, 0.55, to.z + 0.5), to]);
    const rings = (curve, count) =>
      Array.from({ length: count }, (_, i) => {
        const u = i / (count - 1);
        return { position: curve.getPointAt(u), quaternion: new Quaternion().setFromUnitVectors(UP, curve.getTangentAt(u)) };
      });
    return [
      { curve: ask, geometry: new TubeGeometry(ask, 90, 0.33, 24), rings: rings(ask, 9) },
      { curve: answer, geometry: new TubeGeometry(answer, 50, 0.33, 24), rings: rings(answer, 4) },
    ];
  }, [layout]);
}

/** Pneumatic post: a brass-capped capsule carries the text through a glass tube. */
function Capsule({ curve, phase, liquid, children }) {
  const ref = useRef();
  const label = useRef();
  const [tangent] = useMemo(() => [new Vector3()], []);
  useFrame(() => {
    const t = flow[phase];
    const on = t > 0 && t < 1;
    ref.current.visible = on;
    if (label.current) label.current.style.opacity = on ? 1 : 0;
    if (!on) return;
    const u = 0.02 + t * 0.96;
    curve.getPointAt(u, ref.current.position);
    ref.current.quaternion.setFromUnitVectors(UP, curve.getTangentAt(u, tangent));
  });
  return (
    <group ref={ref} visible={false}>
      <mesh material={liquid} geometry={lathe('capsule', [[0, -0.36], [0.2, -0.36], [0.2, 0.36], [0, 0.36]], 24)} castShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} position-y={s * 0.42} rotation-x={s < 0 ? Math.PI : 0} material={metals.brass} castShadow geometry={lathe('capsule-cap', [[0, -0.08], [0.25, -0.08], [0.25, 0.04], [0.12, 0.14], [0, 0.15]], 24)} />
      ))}
      <Html portal={labels} center position={[0, 0, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={label} className="note note-parcel" style={{ opacity: 0 }}>
          {children}
        </div>
      </Html>
    </group>
  );
}

const oneLine = (sql) => {
  const text = sql.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim();
  return text.length > 44 ? `${text.slice(0, 43)}…` : text;
};

export default function Wires({ layout }) {
  const tubes = useTubes(layout);
  const { sql, result } = useStore((s) => s.model);
  const n = result?.rows.length ?? 0;
  return (
    <>
      {tubes.map(({ geometry, rings }, i) => (
        <group key={i}>
          <mesh geometry={geometry} material={glass} renderOrder={3} />
          {rings.map((r, j) => (
            <mesh key={j} {...r} material={metals.brass} geometry={lathe('collar', COLLAR, 32)} castShadow />
          ))}
        </group>
      ))}
      <Capsule curve={tubes[0].curve} phase="query" liquid={plastics.paper}>
        {oneLine(sql)}
      </Capsule>
      <Capsule curve={tubes[1].curve} phase="deliver" liquid={n ? plastics.coral : coffee}>
        {`${n} row${n === 1 ? '' : 's'}`}
      </Capsule>
    </>
  );
}
