/* Login lamp: pull the cord to light the room. Each pull changes the colour of
   the light; after the last colour the lamp goes dark again. Looks only:
   sign-in itself lives in simple-app.js and accounts.js. */
(function () {
  'use strict';
  var HUES = [45, 182, 345, 150, 220];
  var root = document.getElementById('onboarding');
  var cord = document.getElementById('lampCord');
  if (!root || !cord) return;
  var hint = document.getElementById('lampHint');
  var step = HUES.length; // off
  var touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  // Phones get the lighter version: blur and endless animation make them lag.
  if (touch || window.Capacitor) document.documentElement.classList.add('lite');

  function render() {
    var on = step < HUES.length;
    root.classList.toggle('lit', on);
    if (on) root.style.setProperty('--lamp-hue', HUES[step]);
    cord.setAttribute('aria-pressed', String(on));
    cord.setAttribute('aria-label', !on ? 'Pull the cord to switch on the lamp'
      : step === HUES.length - 1 ? 'Pull the cord to switch off the lamp'
      : 'Pull the cord to change the light colour');
    hint.textContent = on ? 'Pull again to change the light' : 'Pull the cord';
  }
  function pull() {
    step = (step + 1) % (HUES.length + 1);
    render();
    root.classList.remove('pulled');
    void root.offsetWidth; // restart the bounce
    root.classList.add('pulled');
  }

  /* tap, click and keyboard pull; dragging the knob down also works */
  var startY = null, dragged = false;
  cord.addEventListener('pointerdown', function (e) {
    startY = e.clientY; dragged = false;
    root.classList.remove('pulled');
    if (cord.setPointerCapture) cord.setPointerCapture(e.pointerId);
  });
  cord.addEventListener('pointermove', function (e) {
    if (startY === null) return;
    var d = Math.max(0, Math.min(34, e.clientY - startY));
    if (d > 6) dragged = true;
    root.style.setProperty('--drag', d + 'px');
  });
  function release() { startY = null; root.style.setProperty('--drag', '0px'); }
  cord.addEventListener('pointerup', function () {
    if (startY === null) return;
    release();
    if (dragged) { pull(); setTimeout(function () { dragged = false; }, 0); }
  });
  cord.addEventListener('pointercancel', release);
  cord.addEventListener('click', function () { if (!dragged) pull(); });

  /* dust floating in the light */
  var dust = document.getElementById('dust');
  for (var i = 0; dust && !touch && i < 34; i++) {
    var p = document.createElement('i');
    p.style.left = (Math.random() * 100) + '%';
    p.style.top = (Math.random() * 100) + '%';
    p.style.animationDelay = (-Math.random() * 14) + 's';
    p.style.animationDuration = (10 + Math.random() * 12) + 's';
    p.style.width = p.style.height = (1 + Math.random() * 2.5) + 'px';
    dust.appendChild(p);
  }

  /* the room leans a little with the mouse pointer, for depth */
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lean(x, y) {
    root.style.setProperty('--tx', Math.max(-1, Math.min(1, x)).toFixed(3));
    root.style.setProperty('--ty', Math.max(-1, Math.min(1, y)).toFixed(3));
  }
  if (!still && !touch) {
    root.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') lean(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
    });
  }

  window.UloLamp = {
    light: function () { if (step >= HUES.length) { step = 0; render(); } }
  };
  render();
})();
