import { mountCar, hasWebGL, PAINTS } from './car3d.js';

const stage = document.getElementById('hero') || document.getElementById('stage');
const canvas = document.getElementById('carCanvas');
if (stage && canvas) {
  if (!hasWebGL()) {
    stage.classList.add('no3d');
  } else {
    const swatchBox = document.getElementById('swatches');
    const hint = document.getElementById('hint');

    PAINTS.forEach((p, i) => {
      const b = document.createElement('button');
      b.className = 'sw';
      b.type = 'button';
      b.title = p.name;
      b.setAttribute('aria-label', p.name);
      b.setAttribute('aria-pressed', String(i === 0));
      b.style.background = '#' + p.body.toString(16).padStart(6, '0');
      b.dataset.paint = p.id;
      swatchBox.appendChild(b);
    });

    const fadeHint = () => hint && hint.classList.add('gone');
    canvas.addEventListener('pointerdown', fadeHint, { once: true });
    setTimeout(fadeHint, 9000);

    try {
      const car = mountCar(canvas, {
        onReady({ thumbnails }) {
          // the card and panel images are rendered from this same model
          const shots = thumbnails([
            { paint: 'graphite', cam: [5.0, 1.65, 4.5] },
            { paint: 'rust',     cam: [-4.5, 1.8, 4.9] },
            { paint: 'racing',   cam: [3.4, 2.5, -5.5] },
            { paint: 'midnight', cam: [2.9, 1.15, 3.2] }
          ]);
          const hasPhoto = slot => {
            const img = slot.querySelector('img[data-real]');
            return !!(img && img.complete && img.naturalWidth > 0);
          };
          document.querySelectorAll('[data-thumb]').forEach(slot => {
            const src = shots[Number(slot.dataset.thumb)];
            if (!src || hasPhoto(slot)) return;   // a real photo takes precedence
            const img = new Image();
            img.src = src;
            img.alt = 'Rendered view of the house coupe';
            img.loading = 'lazy';
            slot.innerHTML = '';
            slot.appendChild(img);
          });
          const panel = document.querySelector('.way-img');
          if (panel && shots[3] && !hasPhoto(panel)) {
            const img = new Image();
            img.src = shots[3];
            img.alt = 'Close rendered view of the house coupe';
            panel.innerHTML = '';
            panel.appendChild(img);
          }
        }
      });

      swatchBox.addEventListener('click', ev => {
        const b = ev.target.closest('.sw');
        if (!b) return;
        car.setPaint(b.dataset.paint);
        swatchBox.querySelectorAll('.sw').forEach(x =>
          x.setAttribute('aria-pressed', String(x === b)));
        fadeHint();
      });
    } catch (err) {
      stage.classList.add('no3d');
    }
  }
}
