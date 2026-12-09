# iCatch
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

## Getting Started

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## gazectl (eye control) in this repo

`gazectl/` is the eye-control engine (Windows desktop app, Android app, Chrome extension,
and `gazectl/web`, the in-browser SDK). How the parts connect:

- **/settings** shows the real **Eye control** switch (`<GazeCtlToggle restore />` from
  `@gazectl/web/react`, a local dependency `file:gazectl/web`). Turning it on asks for the
  camera, calibrates once, then the user selects buttons by looking at them. Video never
  leaves the browser. Off: the switch, the Pause tile, or Esc three times.
- **/emulator** uses `lib/gaze` (`GazeProvider`); its gazectl adapter talks to the desktop
  app's local gaze stream `ws://127.0.0.1:8766/gaze`. Turn the stream on in the desktop app
  with `"gaze_stream": true` in its `settings.json` (installed app: `%LOCALAPPDATA%\gazectl`; localhost pages are
  allowed; add a deployed site to `"gaze_stream_origins"`).
- `npm run dev` / `npm run build` first copy the tracker runtime and model into
  `public/gazectl/` (`npm run gazectl:assets`; ignored by git).

Tests: `cd gazectl/desktop && python -m pytest`, `cd gazectl/web && npm install && npm test && npm run e2e`.
