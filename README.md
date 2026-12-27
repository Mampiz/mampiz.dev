# mampiz.dev

My portfolio. The front page is a line drawing of Barcelona's Eixample that
rebuilds any block you knock down, and each project comes with a small working
model you can break: the operator repairs drift, the gateway opens its circuit,
the admission check refuses a genuine signature from the wrong workflow.

Each project lives in a real building of the city that has something to do with
it, and acts itself out there. webapp-operator has the Tres Xemeneies, where a
lost chimney comes back. provenance-gate has the Arc de Triomf and a barrier
that lets one taxi in and turns the next one away. Ten other buildings are
scattered among the blocks. The page opens in daylight or at night depending on
the time in Barcelona.

![The front page](public/og.png)

Built with [Astro](https://astro.build) and Tailwind CSS v4, with no client
framework. The drawing is computed at build time and arrives as SVG in the page.

## Running it

```bash
npm install
npm run dev      # http://localhost:4321/mampiz.dev
npm run build    # static output in dist/
npm run preview  # serve dist/ exactly as it will be deployed
npm test         # checks the working models and the taxi routes
```

Node 22 or newer.

## Where things are

```
src/
  data/site.ts      copy, projects, merged pull requests, work history
  data/demos.ts     the introduction and scope note of each working model
  data/cv.ts        the extra lines the CV needs
  lib/city.ts       the geometry of the drawing
  lib/landmarks.ts  the real buildings, from the Pedrera to Razzmatazz
  lib/taxi.ts       the taxis, their routes and the barrier
  lib/demos/        the logic of each model, ported from the real project
  components/       header, footer, drawing, project section, models
  pages/            home, cv, cv.txt, the snake game, 404
tests/              tests for the models, the taxis and the buildings
```

A project is one object in the `projects` array, one entry in `demos.ts`, one
component in `components/demos/` and one block in `SITES`, `HOMES` and `TOPS` inside `city.ts`.
Recordings go in `public/media/` and only load when a visitor opens the details
of a project.

The CV has two forms, both generated from the same data: a page that prints to
PDF, and plain text for a terminal.

```bash
curl -L https://mampiz.github.io/mampiz.dev/cv.txt
```

## Deployment

Pushing to `main` builds and publishes to GitHub Pages via
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Enable it once
under **Settings, Pages, Source, GitHub Actions**.

The base path is injected at build time, so moving to a custom domain means
setting `PUBLIC_SITE` and `PUBLIC_BASE` (to `/`) and adding a `CNAME` file.
Nothing in the source changes.

## Licence

Code under the [MIT licence](LICENSE). The written content, screenshots and
photographs are mine and not covered by it.
