/**
 * Screen (DIP) <-> viewport (CSS px) mapping.
 *
 * Gaze providers report screen coordinates; hit-testing needs viewport
 * coordinates. This is the inverse of the usual "element -> screen" estimate:
 *   z      = outerWidth / innerWidth        (page zoom; snapped to 1 within 3%)
 *   border = (outerWidth - innerWidth*z) / 2
 *   left   = screenX + border
 *   top    = screenY + (outerHeight - innerHeight*z) - border   (browser toolbar)
 * In browser fullscreen/kiosk on the primary monitor this collapses to identity,
 * which is the recommended demo setup.
 */

interface Viewport {
  screenX: number;
  screenY: number;
  outerWidth: number;
  outerHeight: number;
  innerWidth: number;
  innerHeight: number;
}

function viewportOrigin(w: Viewport): { left: number; top: number; z: number } {
  let z = w.innerWidth > 0 ? w.outerWidth / w.innerWidth : 1;
  if (!Number.isFinite(z) || z <= 0 || Math.abs(z - 1) < 0.03) z = 1;
  const border = Math.max(0, (w.outerWidth - w.innerWidth * z) / 2);
  const left = w.screenX + border;
  const top = w.screenY + Math.max(0, w.outerHeight - w.innerHeight * z) - border;
  return { left, top, z };
}

export function screenToClient(x: number, y: number, w: Viewport = window): { x: number; y: number } {
  const o = viewportOrigin(w);
  return { x: (x - o.left) / o.z, y: (y - o.top) / o.z };
}

export function clientToScreen(x: number, y: number, w: Viewport = window): { x: number; y: number } {
  const o = viewportOrigin(w);
  return { x: x * o.z + o.left, y: y * o.z + o.top };
}
