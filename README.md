# Flarial scripting documentation

[Production site](https://scripting.flarial.xyz/) · `npm ci` · `npm run dev` · `npm run build`

Cloudflare Pages publishes `main`. V3 is the default. The V2 Lua reference remains at its original URLs with `search: false` to keep legacy results out of V3 search.

## Updating V3

The current snapshot comes from `flarialmc/FlarialV3-dll` at `4547c2ae45893c548e894eb3dc1fdd9c643532dd`, under `docs/scripting`.

- Copy the guide files into `v3/`. Use the source README for `index.md`, adjusting links to `./v3/` and keeping the V3 heading.
- Keep the editor recommendation in `v3/getting-started.md`. Label script fences `angelscript` (highlighted with the C++ grammar). Protect literal Vue delimiters in inline examples with `<code v-pre>` and wrap generic types in backticks.
- Match the sidebar in `.vitepress/config.mts` to the overview and check links after building.

The old `autocomplete_to_md.py` generator and configuration template target Lua only and overwrite the site configuration. Do not run them to update V3.
