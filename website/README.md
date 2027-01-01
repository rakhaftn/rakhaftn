# KIR — The Wanderer

Static Astro portfolio. Use Node 24 and npm from this directory.

```sh
npm ci
npm run dev
```

Open http://localhost:4321/rakhaftn/. For release checks, run the following commands.

```sh
npm run check
npm run build
npx playwright install chromium
npm test
npm run preview
```

## Editing

- Edit the introduction and About page in `src/content/profile/kir.md`. The technologies, focus areas, workflow stages and principles use ordered JSON collections in `src/content/`. Entries default to draft. Use `status: published` only after review. The site requires a published profile.
- Add project Markdown to `src/content/projects` and optionally a matching SVG in `public/covers` with `cover: true`. Set `featured: true` for homepage inclusion. Case studies live under `/rakhaftn/projects/<id>/`. The schema lives in `src/content.config.ts`. Add a repository field only for an approved public GitHub URL. Set `caseStudy: true` only after reviewing the Markdown body for accuracy and public release. Use second-level headings for major sections. Empty published studies fail the build.
- The original landscape covers and AI Central overview derive from the public README and project SVGs at commit `06e396a`. They carry no private repository links.
- Astro loads `sync-art.mjs` at startup. It reads the profile files and emits the extracted WebPs, standalone icon artwork, horizon and license notices under ignored `public/profile/`. Restart after editing source artwork. Keep the repository root intact when building.
- Cinzel is self-hosted under the SIL Open Font License. Devicon's MIT notice is shipped alongside it. Technology marks belong to their respective owners. Confirm public reuse rights for the supplied Nightreign screenshots and emblem before release. The repository contains no separate redistribution grant for them.
- Motion preferences are local to this browser. System reduced motion takes priority. Reduced keeps immediate interaction feedback. Off disables automatic animation. No audio or tracking is included.

- Optional profile fields are `linkedin`, `email` and `cv`. For a CV use an approved PDF filename under `public/`. Anything in the repository may be public even when excluded from the build. Never commit private material or unapproved personal details.

## Release

After approval, push main. In Settings → Pages choose GitHub Actions. Run Deploy portfolio manually from main under Actions. The workflow publishes only `website/dist`. Check https://rakhaftn.github.io/rakhaftn/ and refresh any published case study directly. If changing the repository name, update the Astro base and robots sitemap URL.

Keep the root README unchanged until the live site is verified and the profile link is approved.
