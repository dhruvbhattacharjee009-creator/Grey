# GREY — Photo, reimagined.

GREY is an installable, offline-capable photo editing PWA with a professional, Photoshop-inspired workspace.

## Stack
- React + TypeScript + Vite
- Browser-based image processing and JPEG export
- Web App Manifest + service worker
- GitHub Actions + GitHub Pages

## Run locally
```sh
npm install
npm run dev
```

## Build
```sh
npm run build
```

## GitHub Pages
The workflow in `.github/workflows/deploy.yml` builds and deploys the `dist` directory on pushes to `main`. In repository Settings → Pages, choose **GitHub Actions** as the deployment source.

## Current capabilities
- Import local JPG, PNG and WebP images
- Live exposure, contrast, highlights, shadows, temperature and saturation
- Eight starting looks: Original, 35mm, Portra, Noir, Cinema, Afterglow, Slate and Flashback
- Film grain and vignette preview/export
- Undo, redo, reset, zoom and before/after comparison
- High-resolution JPEG export
- Installable app shell with offline caching

Images are processed in the browser and are not uploaded to a GREY server.

## Build status
The main branch is continuously built and deployed through GitHub Actions.

## Enable the first deployment
Before the first live deployment, open repository Settings → Pages → Build and deployment. Set Source to **GitHub Actions** and save. Then open Actions → Build and deploy GREY PWA → Run workflow on `main` (or push another commit). Later pushes deploy automatically.
