import { CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';

const std = (props) => new MeshStandardMaterial(props);
const phys = (props) => new MeshPhysicalMaterial(props);

/** Shared by every model, so the GPU switches programs as rarely as possible. */
export const metals = {
  steel: std({ color: '#c9d0da', metalness: 1, roughness: 0.24 }),
  brushed: std({ color: '#b4bcc8', metalness: 1, roughness: 0.4 }),
  aluminium: std({ color: '#dfe4ec', metalness: 0.9, roughness: 0.32 }),
  brass: std({ color: '#d8a657', metalness: 1, roughness: 0.22 }),
  dark: std({ color: '#2a3140', metalness: 0.85, roughness: 0.35 }),
  rubber: std({ color: '#1a1f2a', roughness: 0.85 }),
};

export const plastics = {
  black: phys({ color: '#1b202b', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  enamel: phys({ color: '#1d2d4d', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),
  coral: phys({ color: '#e4643f', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 }),
  paper: std({ color: '#f6efe2', roughness: 0.9 }),
};

export const ceramics = {
  cream: phys({ color: '#f3ead9', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, side: DoubleSide }),
  white: phys({ color: '#fbfaf6', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, side: DoubleSide }),
  clay: std({ color: '#b5714c', roughness: 0.85 }),
};

/** Reflective but not refractive: real transmission would render the whole scene twice. */
export const glass = phys({
  color: '#dcebf5',
  transparent: true,
  opacity: 0.26,
  roughness: 0.04,
  metalness: 0,
  clearcoat: 1,
  clearcoatRoughness: 0.03,
  envMapIntensity: 1.6,
  side: DoubleSide,
  depthWrite: false,
});
export const coffee = phys({ color: new Color('#2b140a'), roughness: 0.12, clearcoat: 1 });

function woodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(0, 0, 128, 256);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const x = random() * 128;
    ctx.strokeStyle = `rgba(${random() > 0.5 ? '58,32,14' : '196,142,92'},${0.12 + random() * 0.25})`;
    ctx.lineWidth = 0.6 + random() * 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + random() * 14 - 7, 90, x + random() * 14 - 7, 170, x, 256);
    ctx.stroke();
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
export const wood = phys({ map: woodTexture(), roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.4 });
