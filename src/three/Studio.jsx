import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useColors } from './theme.js';

/** A small photo studio: one shadow-casting key light, a cool fill, and soft boxes for reflections. */
export default function Studio({ quality }) {
  const c = useColors();
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.environmentIntensity = c.env;
  }, [scene, c]);

  return (
    <>
      <ambientLight intensity={c.ambient} color="#e9f0ff" />
      <directionalLight
        key={quality.shadow}
        castShadow
        position={[-9, 20, 10]}
        intensity={c.key}
        color="#fff6ea"
        shadow-mapSize={[quality.shadow, quality.shadow]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={4}
        shadow-camera-far={46}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />
      <directionalLight position={[12, 9, 6]} intensity={0.45} color="#cfdcff" />
      <Environment resolution={256} frames={1} environmentIntensity={c.env}>
        <color attach="background" args={['#8d9db8']} />
        <Lightformer intensity={3} position={[0, 9, 2]} rotation-x={Math.PI / 2} scale={[14, 8, 1]} />
        <Lightformer intensity={4} position={[-8, 3, 4]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} color="#fff3e2" />
        <Lightformer intensity={2.4} position={[8, 3, 2]} rotation-y={-Math.PI / 2} scale={[6, 5, 1]} color="#dbe6ff" />
        <Lightformer intensity={2} position={[0, 2, 9]} rotation-y={Math.PI} scale={[12, 2, 1]} />
        <Lightformer intensity={0.5} position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} color="#5b6b88" />
      </Environment>
    </>
  );
}
