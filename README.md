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
docker compose pull
docker compose up -d
```

Open [http://localhost:8080](http://localhost:8080).

GitHub Actions publishes the container to GitHub Container Registry when
changes are pushed to `main` or a `v*` version tag. Pull requests build the
image without publishing it. On a server, run `docker compose pull` followed by
`docker compose up -d` to deploy the published image without building the
application there.

The GHCR package may need to be made public in the repository's package
settings for anonymous pulls. If it remains private, authenticate to GHCR on
the server with a token that has package read access before pulling.

## Run locally

Requires Node.js 26+.

```sh
npm install
npm run dev
```

Production assets can be built with `npm run build`.

The PNG is rendered at 1200 × 1200 pixels. Both SVG and PNG downloads are
available after the generated QR passes the scanability check.
