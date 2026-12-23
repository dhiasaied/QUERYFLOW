import { Suspense, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import { useStore } from '../store/useStore.js';
import { isAwake, wake } from '../lib/motion.js';
import { loadFonts, setAnisotropy } from '../lib/textures.js';
import { detectQuality, TIERS } from '../lib/quality.js';
import { labels } from './labels.js';
import CameraRig from './CameraRig.jsx';
import Studio from './Studio.jsx';
import Ground from './Ground.jsx';
import TableBoard from './TableBoard.jsx';
import ResultBoard from './ResultBoard.jsx';
import Storefront from './Storefront.jsx';
import Station from './Station.jsx';
import Wires from './Wires.jsx';
import Notes from './Notes.jsx';
import Lineage from './Lineage.jsx';

/** Requests frames only while something is moving. */
function Heartbeat() {
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);
  useEffect(() => {
    let frame;
    const tick = () => {
      if (isAwake() && !document.hidden) invalidate();
      frame = requestAnimationFrame(tick);
    };
    tick();
    const unsubscribe = useStore.subscribe(() => wake(0.8));
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
    };
  }, [invalidate]);
  useEffect(() => wake(0.5), [size]);
  return null;
}

/** Drops the pixel ratio when a run of consecutive frames is slow. */
function FrameGuard({ floor }) {
  const setDpr = useThree((s) => s.setDpr);
  const [state] = useState({ slow: 0, last: 0 });
  useFrame(({ gl }) => {
    const now = performance.now();
    const ms = now - state.last;
    state.last = now;
    if (ms > 250) return;
    state.slow = ms > 34 ? state.slow + 1 : Math.max(0, state.slow - 2);
    if (state.slow > 24) {
      state.slow = 0;
      const next = Math.max(floor, gl.getPixelRatio() - 0.25);
      if (next < gl.getPixelRatio()) setDpr(next);
    }
  });
  return null;
}

function World() {
  const layout = useStore((s) => s.layout);
  const tables = useStore((s) => s.model.tables);
  return (
    <>
      <Ground layout={layout} />
      {tables.map((t) => (
        <TableBoard key={t.name} table={t} board={layout.boards[t.name]} />
      ))}
      <ResultBoard layout={layout} />
      <Storefront layout={layout} />
      <Station layout={layout} />
      <Wires layout={layout} />
      <Lineage layout={layout} />
      <Notes layout={layout} />
    </>
  );
}

export default function Experience({ onReady }) {
  const [fonts, setFonts] = useState(false);
  const [quality, setQuality] = useState(TIERS.medium);
  useEffect(() => {
    loadFonts().then(() => setFonts(true));
  }, []);

  // Ordinary screens are supersampled a little when the GPU allows it: the scene is mostly small text.
  const dpr = Math.min(quality.dpr, Math.max(window.devicePixelRatio, quality.sample));

  return (
    <>
      <div ref={labels} className="labels" />
      <Canvas
        frameloop="demand"
        shadows={{ type: PCFShadowMap }}
        dpr={dpr}
        camera={{ fov: 19, near: 1, far: 220 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = NeutralToneMapping;
          setAnisotropy(gl.capabilities.getMaxAnisotropy());
          setQuality(detectQuality(gl.getContext()));
        }}
        onPointerMissed={() => useStore.getState().set({ pinned: null })}
        aria-hidden="true"
      >
        <Heartbeat />
        <FrameGuard floor={quality.floor} />
        <CameraRig />
        <Studio quality={quality} />
        {fonts && (
          <Suspense fallback={null}>
            <World />
            <Ready onReady={onReady} />
          </Suspense>
        )}
      </Canvas>
    </>
  );
}

function Ready({ onReady }) {
  useEffect(() => {
    wake(2);
    onReady?.();
  }, [onReady]);
  return null;
}
