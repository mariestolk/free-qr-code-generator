# Forever free QR Code Generator

A simple website to generate free, static QR codes. No sign-up, no subscription, and they never expire.

**Use it here: https://mariestolk.github.io/free-qr-code-generator/**

![Screenshot of the QR code generator](screenshot.png)

## Why static?

Many QR code sites make *dynamic* codes: the code points to their server, which redirects to your link. This allows those sites to switch your code off when you stop paying, even after you've printed it. **A static code stores your link in the pattern itself, so it keeps working forever, with no server in between.**

**The trade-off**: you can't change a static code's destination afterwards, and there are no scan statistics. But your code points to your website directly, and it is forever yours.

## Features

- Any text or link, with live preview
- Size, colours and error-correction level
- PNG and SVG download (SVG is best for print)
- Runs entirely in the browser: no backend, no cookies, no tracking, and what you type is never sent anywhere.

## Run it locally

1. Clone the repository:

   ```
   git clone https://github.com/mariestolk/free-qr-code-generator.git
   cd free-qr-code-generator
   ```

2. Open `index.html` in your browser, for example by double-clicking it.

There is no build step and nothing to install. Everything runs in the browser, so the generator also works offline.

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/mariestolk/free-qr-code-generator/issues).

## Licence

[MIT](LICENSE). Uses [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 by Kazuhiko Arase ([MIT](vendor/qrcode-generator.LICENSE)), included in `vendor/`.

QR Code is a registered trademark of DENSO WAVE INCORPORATED.
