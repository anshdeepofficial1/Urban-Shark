# Banana Bandits — Island Rush

Web-first arcade delivery game built from the supplied Banana Bandits project. React, Three.js, React Three Fiber and Rapier. No external game service required for solo gameplay. The original stylized arcade interface, character roster, vehicle selection, rival AI and cargo mechanics remain.

## Run

Node.js 22 recommended.

```sh
npm install
npm test
npm run dev
```

Production: `npm run build`, then `npm run preview`. Deploy `dist/` to a static web host (Vite preset on Vercel). No environment variables are required for standalone solo mode.

## Controls

WASD / arrows drive; Space drifts; R recovers; Esc pauses; M expands the map. Touch controls are available on mobile; landscape is recommended. Select Explore Islands for a no-timer session, or Play Race for a 5-minute cargo competition. Existing graphics settings retain High and Balanced modes; touch devices start on Balanced by default.

## Changes

- Expanded main island, coastal highway, Coconut Town, Coral Key, causeway and offshore scenery. 51 connected navigation nodes, 77 road links and 46 cargo spawns.
- Procedural ocean shading with animated waves, coastal shallows, surf, sun glints and Fresnel-style highlights; no remote texture required.
- Instanced roads and vegetation, detailed building facades, revised terrain shading.
- Progressive throttle, speed-sensitive steering, gentler boost, braking and reverse; live monkey poses and chassis-following reactions.
- Standalone HTML/Vite/Tailwind setup, responsive UI and CI for logic tests and production build.

## Verification and limitations

Logic tests check route connectivity, dry cargo and road sampling, and the actual driving helper. TypeScript syntax was checked locally; dependency installation and browser/WebGL rendering need a connected environment. This is an original game inspired by the public Deadline Delivery gameplay concept, not its assets, source, or exact animation rig. Graphics and device frame rate require live testing. Background music in the supplied project still references its original remote audio URL; offline audio is not guaranteed. Mobile is a responsive web version, not an Android APK. The web app manifest does not provide full offline installation.

Reference: https://store.steampowered.com/app/3745310/DEADLINE_DELIVERY/
