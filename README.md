# For Mobina ♡

A one-page, mobile-first love letter: a glossy 3D heart (Three.js) emerges from the dark. One tap bursts it into hearts, rose petals and gold light, and then "Mobina" is written in light.

- Three.js WebGL scene, with an automatic SVG + 2D-canvas fallback when WebGL is unavailable (force it with `?lite`).
- Respects `prefers-reduced-motion`.
- Fonts are self-hosted (Great Vibes, Cormorant Garamond), so nothing loads from third-party CDNs.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173 (also on your LAN for phone testing)
npm run build      # outputs static site to dist/
npm run preview    # serves dist/ at http://localhost:4173
node scripts/verify.mjs http://localhost:4173/ shots   # mobile smoke test + screenshots
```

## Publish (any static host)

`dist/` is a fully static site with relative paths, so it works from any folder or sub-path.

- **GitHub Pages** (this repo): `npm run build`, then push `dist/` to the `gh-pages` branch
  (`git subtree push --prefix dist origin gh-pages`, or copy it into a fresh checkout of that branch).
  Pages is configured to serve `gh-pages` / root.
- **Netlify Drop**: open https://app.netlify.com/drop and drag the `dist` folder in.
- **Cloudflare Pages**: Workers & Pages → Create → Pages → Upload assets → upload `dist`.

If the URL changes, update the `og:url` and `og:image` tags in `index.html` so link previews show the heart.
