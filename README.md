# Space Doodles

A drawing app for kids. It runs fully on the phone, works offline, and keeps drawings on the device (in the browser's IndexedDB storage).

## Put it on your phone

The app has to be served over HTTPS once so Android can install it. Any static host works. Two easy options:

- **Cloudflare Pages:** Workers & Pages → Create → Pages → "Upload assets", then drop this folder in.
- **GitHub Pages:** push these files to a repo, then Settings → Pages → deploy from the main branch.

Then open the site in Chrome on the phone and tap **Install app** (in the My drawings menu) or Chrome's menu → **Add to Home screen**. After that it opens like a normal app, with no browser bar, and works with no internet.

## Files

- `index.html` – the app
- `stamps.js` – all stamps and faces, drawn in code (no images)
- `sw.js` – offline support
- `manifest.webmanifest`, `icon-*.png` – app name and icons

## Notes

- Drawings stay on this device. Uninstalling the app or clearing Chrome's site data removes them, so use **Download picture** for keepers.
- To publish an update, bump `V` in `sw.js` so phones pick up the new files.
- Testing on your computer: run `python3 -m http.server` in this folder and open http://localhost:8000.
