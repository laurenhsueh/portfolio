# laurenhsueh.com

Lauren Hsueh's portfolio. React + Vite, with three.js / react-three-fiber for the 3D parts.

All rights reserved: see [LICENSE](LICENSE).

```
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Deploying

Every push to `main` builds the site and publishes it to GitHub Pages
(`.github/workflows/deploy.yml`). The custom domain is set in `public/CNAME`.

## Where things are

- `src/site/`: the site. `Site.jsx` has the routes; `SiteNav.jsx`, `Footer.jsx` and `SiteCursor.jsx` are on every page
  - `Notice.jsx`: the not found, offline, loading and "didn't load" screens
  - `hero/`: the homepage's opening poster. Its colors and light are in `look.js`; `/?tune` opens a panel to try others
  - `garden/`: the sky garden and the view inside a project
  - `case/`: one file per case study, plus the parts they share (`Shell.jsx`, `Film.jsx`, `PhoneClip.jsx`)
  - `content/`: words, links and lists of projects. `pages.js` holds every page's title and link preview
  - `hooks/`: theme, routes, reduced motion, connection
- `src/three/`: the butterfly's wings, materials and smoke
- `src/elephant/`, `src/lab/`: the live Elephant app and the butterfly lab
- `public/sw.js`, `public/offline.html`: what shows with no connection

## Adding a page

Add it to `content/pages.js`, then run `npm run og` with the dev server up. Any path not in that list is "Page not found".
Loading something from another website? Allow it in `securityPolicy` in `vite.config.js` first.
Case study videos need a smaller copy for phones next to them, named `hover-phone.mp4`.
