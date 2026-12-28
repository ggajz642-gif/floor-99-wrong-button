export interface CameraShake {
  trauma: number;
  decay: number;
  kickX: number;
  kickY: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  phase: number;
}

export function createCameraShake(decay: number): CameraShake {
  return {
    trauma: 0,
    decay,
    kickX: 0,
    kickY: 0,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    phase: 0,
  };
}

export function addCameraTrauma(
  camera: CameraShake,
  amount: number,
  dirX: number,
  dirY: number,
  decay?: number,
): void {
  camera.trauma = Math.min(1, camera.trauma + Math.max(0, amount));
  camera.kickX += dirX * amount * 11;
  camera.kickY += dirY * amount * 11;
  if (decay !== undefined) {
    camera.decay = Math.max(0.4, decay);
  }
}

export function updateCameraShake(camera: CameraShake, dt: number): void {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  camera.phase += safeDt * 42;

  if (camera.trauma > 0) {
    camera.trauma = Math.max(0, camera.trauma - camera.decay * safeDt);
  }

  const kickDamp = Math.exp(-16 * safeDt);
  camera.kickX *= kickDamp;
  camera.kickY *= kickDamp;

  const shake = camera.trauma * camera.trauma;
  const maxOffset = 14;
  const noiseX = Math.sin(camera.phase * 1.13) * 0.65 + Math.cos(camera.phase * 2.41) * 0.35;
  const noiseY = Math.cos(camera.phase * 1.37) * 0.65 + Math.sin(camera.phase * 2.19) * 0.35;
  const noiseR = Math.sin(camera.phase * 1.71);

  camera.offsetX = noiseX * shake * maxOffset + camera.kickX;
  camera.offsetY = noiseY * shake * maxOffset + camera.kickY;
  camera.rotation = noiseR * shake * 0.018;
}
