# Beeston Free QR

A browser-based QR generator for HTTP and HTTPS URLs with a recognized TLD.
Generated codes use high error correction, include the Beeston Free logo by
default, and are decoded with jsQR after the optional logo has been applied.
Downloads are enabled only when the final image decodes back to the entered URL.
QR modules can be black, white, or `#1b3e4a`, with an independently selected
white, `#1b3e4a`, or transparent background. Matching opaque foreground and
background colors cannot be selected. Transparent downloads should be placed
on a background with sufficient contrast; the scan test composites them onto a
contrasting color for verification.

## Run with Docker Compose

```sh
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080).

## Run locally

Requires Node.js 26+.

```sh
npm install
npm run dev
```

Production assets can be built with `npm run build`.

The PNG is rendered at 1200 × 1200 pixels. Both SVG and PNG downloads are
available after the generated QR passes the scanability check.
