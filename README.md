# AFTERLIGHT — The Last City

A mobile-first cinematic 3D exploration game set in Elarion, a city that has lived without a sunrise for 47 years.

## Current build: v0.2 — Euljiro After Dark

The city environment takes visual inspiration from late-1990s Seoul's older downtown neighbourhoods: compact low-rise concrete and brick shop-houses, Korean Hangul storefront signs, narrow side streets, rooftop water tanks, exterior air-conditioning units, utility poles and overhead wires, a subway entrance, street-food cart, payphone, vending machines, compact cars and distant apartment blocks. It is a fictional place, not a one-to-one reconstruction of a real street.

- Expanded procedural 3D neighbourhood and street grid
- Korean-inspired Hangul shop signs rendered locally with canvas textures
- Rain, wet-night atmosphere, haze and warm sodium street lighting
- Rooftop clutter, balconies, utility cables, street furniture and vehicles
- Basic building collision and improved mobile joystick direction
- First transmission now points toward the old station
- Three.js + Vite, tuned for low-power mobile devices

## Development

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
npm run build
```

## Deployment

Import this repository into Vercel. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.

## Controls

- Mobile: left virtual joystick to move; drag the right side of the screen to look; INTERACT to use nearby objects.
- Desktop: WASD / arrow keys to move; mouse to look; E to interact; Escape to pause; Shift to walk faster.

## Next

1. Finish the subway mission and interior
2. Add collectible memories, inventory and environmental puzzles
3. Add district-to-district navigation and save system
4. Add original ambience and sound design
5. Performance profiling and device testing

AFTERLIGHT is an original fictional game project.
