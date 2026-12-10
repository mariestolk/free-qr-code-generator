(function () {
  'use strict';

  const QUIET_ZONE = 4; // Empty modules around the code, as required by the QR standard.
  const MAX_BYTES = 2953; // The most any QR code can hold (largest size, lowest error correction).
  const $ = (id) => document.getElementById(id);
  const ui = {};
  ['form', 'text', 'size', 'foreground', 'background', 'level', 'preview',
    'png', 'svg', 'error', 'contrast'].forEach((id) => { ui[id] = $(id); });
  const placeholder = ui.preview.innerHTML;
  let current = null;

  // Encode as UTF-8 so accents, emoji and non-Latin scripts work.
  qrcode.stringToBytes = (text) => Array.from(new TextEncoder().encode(text));

  function makeCode(text, level) {
    const qr = qrcode(0, level); // 0 picks the smallest version that fits.
    qr.addData(text, 'Byte');
    qr.make();
    return qr;
  }

  // True if no QR code could hold this text, whatever the error correction level.
  // UTF-8 never takes fewer bytes than text.length, so checking the length first
  // rejects a huge paste at once, instead of encoding it and freezing the page.
  function tooLongForAnyCode(text) {
    return text.length > MAX_BYTES || new TextEncoder().encode(text).length > MAX_BYTES;
  }

  // Whole-pixel modules keep PNGs sharp; leftover pixels widen the margin.
  function layout(qr, size) {
    const count = qr.getModuleCount();
    const cell = Math.floor(size / (count + QUIET_ZONE * 2));
    return { count, cell, offset: Math.floor((size - count * cell) / 2) };
  }

  // Calls draw(x, y, width, height) for every horizontal run of dark modules.
  function eachRun(qr, size, draw) {
    const { count, cell, offset } = layout(qr, size);
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (!qr.isDark(row, col)) continue;
        const start = col;
        while (col + 1 < count && qr.isDark(row, col + 1)) col++;
        draw(offset + start * cell, offset + row * cell, (col - start + 1) * cell, cell);
      }
    }
  }

  function toSvg({ qr, size, foreground, background }) {
    let path = '';
    eachRun(qr, size, (x, y, w, h) => { path += `M${x} ${y}h${w}v${h}h-${w}z`; });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" ` +
      `viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
      `<path fill="${background}" d="M0 0h${size}v${size}H0z"/>` +
      `<path fill="${foreground}" d="${path}"/></svg>`;
  }

  function toCanvas({ qr, size, foreground, background }) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    context.fillStyle = background;
    context.fillRect(0, 0, size, size);
    context.fillStyle = foreground;
    eachRun(qr, size, (x, y, w, h) => context.fillRect(x, y, w, h));
    return canvas;
  }

  function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastWarning(foreground, background) {
    const f = luminance(foreground);
    const b = luminance(background);
    const ratio = (Math.max(f, b) + 0.05) / (Math.min(f, b) + 0.05);
    if (ratio < 4) return 'These colours are too similar to scan reliably. Try a darker code or a lighter background.';
    if (f > b) return 'Some scanners can’t read a light code on a dark background. A dark code on a light background is safer.';
    return '';
  }

  function showMessage(element, message) {
    if (element.textContent !== message) element.textContent = message;
    element.hidden = !message;
  }

  // Something like "example.com/page", without a scheme.
  function looksLikeBareUrl(text) {
    return /^([a-z0-9-]+\.)+[a-z]{2,}([/?#:]\S*)?$/i.test(text);
  }

  function render() {
    const text = ui.text.value.trim();
    const foreground = ui.foreground.value;
    const background = ui.background.value;
    let error = '';
    current = null;

    if (tooLongForAnyCode(text)) {
      error = 'That’s too much for one QR code. Please shorten it.';
    } else if (text) {
      try {
        const qr = makeCode(text, ui.level.value);
        current = { qr, size: Number(ui.size.value), foreground, background };
      } catch (e) {
        error = /overflow/.test(String(e))
          ? 'That’s too much for one QR code. Shorten it or choose a lower error correction level.'
          : 'Something went wrong making this code. Please try different text.';
      }
    }

    if (current) {
      ui.preview.innerHTML = toSvg(current);
      const picture = ui.preview.firstElementChild;
      picture.setAttribute('role', 'img');
      picture.setAttribute('aria-label', 'Preview of your QR code');
    } else {
      ui.preview.innerHTML = placeholder;
    }
    ui.png.disabled = ui.svg.disabled = !current;
    showMessage(ui.error, error);
    ui.text.setAttribute('aria-invalid', String(Boolean(error)));
    showMessage(ui.contrast, contrastWarning(foreground, background));
    $('scheme-hint').hidden = !looksLikeBareUrl(text);
  }

  function download(blob, extension) {
    if (!blob) {
      showMessage(ui.error, 'Your browser couldn’t create this image. Try a smaller size or SVG.');
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qr-code.${extension}`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  ui.form.addEventListener('input', render);
  ui.form.addEventListener('submit', (event) => event.preventDefault());
  ui.png.addEventListener('click', () => {
    if (current) toCanvas(current).toBlob((blob) => download(blob, 'png'), 'image/png');
  });
  ui.svg.addEventListener('click', () => {
    if (current) download(new Blob([toSvg(current)], { type: 'image/svg+xml' }), 'svg');
  });
  $('add-scheme').addEventListener('click', () => {
    ui.text.value = 'https://' + ui.text.value.trim();
    render();
    ui.text.focus();
  });

  // Browsers may restore form values after a reload or when going back.
  window.addEventListener('pageshow', render);
  render();
})();
