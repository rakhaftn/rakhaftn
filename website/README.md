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

- Edit the introduction and section copy in `src/pages/index.astro`. Verify changes against the public profile.
- Add project Markdown to `src/content/projects` and a matching SVG in `public/covers`. The schema lives in `src/content.config.ts`. Add a repository field only for an approved public GitHub URL. Set `caseStudy: true` only after reviewing the Markdown body for accuracy and public release. Use second-level headings for major sections. Empty published studies fail the build.
- The four overview cards and their cropped landscape art derive from the public README and project SVGs at commit `06e396a`. They carry no private repository links.
- Astro loads `sync-art.mjs` at startup. It reads the profile files and emits the extracted WebPs, standalone icon artwork, horizon and license notices under ignored `public/profile/`. Restart after editing source artwork. Keep the repository root intact when building.
- Cinzel is self-hosted under the SIL Open Font License. Devicon's MIT notice is shipped alongside it. Technology marks belong to their respective owners. Confirm public reuse rights for the supplied Nightreign screenshots and emblem before release. The repository contains no separate redistribution grant for them.
- Motion preferences are local to this browser. System reduced motion takes priority. Reduced keeps immediate interaction feedback. Off disables automatic animation. No audio or tracking is included.

## Release

After approval, push main. In Settings → Pages choose GitHub Actions. Run Deploy portfolio manually from main under Actions. The workflow publishes only `website/dist`. Check https://rakhaftn.github.io/rakhaftn/ and refresh any published case study directly. If changing the repository name, update the Astro base and robots sitemap URL.

Keep the root README unchanged until the live site is verified and the profile link is approved.
