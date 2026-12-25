import { mountWheel, hasWebGL } from './car3d.js';
const c = document.getElementById('wheelCanvas');
if (c && hasWebGL()) {
  try { mountWheel(c); } catch (e) { c.closest('.wheel-stage')?.remove(); }
} else if (c) {
  c.closest('.wheel-stage')?.remove();
}
