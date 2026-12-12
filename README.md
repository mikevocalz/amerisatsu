# Amerisatsu

Explore American tokusatsu by series, season, episode, character or collectible. A series and each of its seasons have independent ratings and discussions.

[Phone](docs/previews/phone.png) · [Desktop](docs/previews/desktop.png) · [Comics](docs/previews/comics.png) · [Hardcover](docs/previews/hardcover.png) · [Issue](docs/previews/issue.png) · [Journal](docs/previews/journal.png)

Expo and Next render the same screens in packages/app. The web host connects Kinetrell to Lenis and GSAP and respects reduced motion. Power Rangers is a franchise with 26 named series across four eras. The index also includes 19 other shows. Some shows have no episode records yet.

## Workspace

This replaces the TV project. The template is [Universal Spatial Starter / Atelier](https://github.com/mikevocalz/universal-spatial-starter/tree/de7c57d9c01d3074b8331aabf70f1d599fa16612). Its MIT license, adaptive placement policy, pane geometry, device hooks, reserved-region modules and spatial layout adapter are retained. The width tokens live alongside the pane policy. The app, theme, authentication, Bun API and archive are specific to Amerisatsu. The furniture demo, commerce services and Atelier staff apps are excluded.

| Workspace | Responsibility |
| --- | --- |
| apps/mobile | Expo 59, native local modules, Metro, iOS and Android |
| apps/web | Next.js with React Native Web, same-origin API proxy |
| apps/api | Bun HTTP service, SQLite storage, operator review CLI |
| apps/cms, packages/payload | Payload admin, editorial collections and access controls |
| packages/app | Shared catalog, community, profiles and claim screens |
| packages/ui, packages/theme | Adaptive navigation, hinges, device capabilities and colors |
| packages/spatial | Capability-gated Viro layout adapter |
| packages/auth, packages/data | Session clients and versioned reference records |

Use Bun 1.4.5 and Node 24. Expo and Next use Node tooling. Run commands from the workspace root.

~~~sh
bun install --frozen-lockfile
# Generate once and keep the same secret in your private environment
export PAYLOAD_SECRET="$(openssl rand -hex 32)"
NODE_ENV=development bun run cms:seed
bun run dev:web
~~~

Visit http://localhost:3000. Use bun run dev to include Expo. Use bun run ios or bun run android with the native toolchains for a development client. A native build is required for the custom fold and Viro modules. For a phone, provide EXPO_PUBLIC_API_URL as an HTTPS API origin before building. Local emulator defaults use port 8787. Release builds reject insecure API URLs.

Phone navigation places the brand and account in the header and tabs below. Foldable covers and tablets retain the right rail. Supported hinges split the series index and detail. Headsets use a left rail. Separate spatial windows require the optional Viro spatial exports. The npm Viro build falls back to the inline shell when they are absent. No immersive scene or hardware qualification is included.

~~~sh
bun run cms:test
bun run check
bun test
bun run build
cd apps/mobile
bunx expo export --platform all
~~~

Run bun tooling/check-versions.mjs to check direct versions against the npm registry. Expo 59 uses next, Payload uses beta and Kinetrell follows the pinned Atelier revision. The Bun lockfile pins the resolved graph.

## Journal

Open http://localhost:3001/admin locally to create the first staff administrator before exposing the server. Staff accounts are separate from fan profiles. The optional development seed creates two articles. Posts support rich text, galleries, citations, reviews, spoilers, archive links, revisions, corrections, SEO and scheduled visibility. Run bun run cms:test against the disposable test database to verify permissions and publication rules.

Run bun run --cwd apps/cms start alongside the API and web server after building. Persist PAYLOAD_SECRET, the PAYLOAD_DB SQLite file (default file:journal.sqlite under apps/cms) and apps/cms/uploads. Set CMS_ORIGIN for the API to reach Payload (default http://127.0.0.1:3001) and CMS_PUBLIC_ORIGIN to the public HTTPS origin for uploaded images. Configure production email and backups before launch.

## Community and credits

The API stores the database in amerisatsu.sqlite at the root unless AMERISATSU_DB is set. Run bun run api and bun run --cwd apps/web start in separate processes after building. Configure PUBLIC_ORIGIN on the API to match the browser origin exactly, including scheme and port. Set API_ORIGIN at Next build time for an upstream other than http://127.0.0.1:8787. Use TLS, persistent storage and a single API writer. The browser uses an HttpOnly cookie. Native sessions use SecureStore. Authentication, one vote per account and topic, comment ownership, and one reply level are server-enforced.

Select Cast, find a performer and choose the exact role. Submit a public profile URL. My credits displays a random code. Review is manual. Only an approved role yields a public badge. A profile name never changes the credited name.

~~~sh
bun run review list
bun run review approved CLAIM_ID "Record the independent identity and role checks"
bun run review rejected CLAIM_ID "Document why the evidence was insufficient"
bun run review revoked CLAIM_ID "Record the reason for withdrawing the badge"
~~~

Keep operator access and review output private. Independently find the actor or agency through an established source, confirm control using the posted challenge, and check the actual credit. Treat submitted URLs as untrusted. Never rely solely on the directory link or display name. No government ID is requested. Before public launch, add reporting, moderation, recovery, backups and a retention policy for proof URLs and reviewer notes. This service is designed for one host.

## Catalog API

- Follow /api/v1/franchises → /api/v1/series?franchiseId=power-rangers → /api/v1/seasons?seriesId=pr-mighty-morphin → /api/v1/episodes?seasonId=s01. Filter the guide with /api/v1/guide?series=pr-mighty-morphin&kind=monsters.
- Browse /api/v1/runs, /api/v1/comics?publisher=BOOM%21%20Studios and /api/v1/hardcovers/9781684153435. The snapshot includes 312 records across 38 runs and groups, 723 covers and 17 BOOM! deluxe hardcovers. The 237 collection links represent 220 distinct works. Additional material is listed separately. Archive issues without verified original covers use labeled collection art. Coverage is partial.
- Read published articles at /api/v1/posts and /api/v1/posts/:slug.

- GET /api/v1/topics, /actors, /credits and /toys under the same prefix return 25 records with a next URL. Append /ID to read one. The toys endpoint contains Lightning Collection releases with original product links, factual fields and external photo URLs. Four listings have index information only. Products with the same item number can have different packaging.
- GET /api/v1/guide?season=s01&kind=monsters returns matching names and IDs. The optional q parameter filters names. Use kind=toys for the wider archive, including Mystic Knights and Beetleborgs. The two catalogs overlap.
- GET /api/v1/guide/s01e02 links to /api/v1/guide/monsters-pudgy-pig and back through the episode appearances group. Empty appearance lists indicate incomplete documentation.
- GET /api/ratings and /api/comments?topic=s01 supply community data. Authenticated writes use PUT or DELETE /api/ratings and POST /api/comments. Send JSON with topic and stars or body and optional parent. Public member responses exclude claim evidence.

## Data provenance

After importing topics, run bun tooling/series.mjs to rebuild the franchise hierarchy. tooling/comics.py processes saved source pages and tooling/artwork.mjs builds the local thumbnail packs. Comic sources include [BOOM! Studios](https://shop.boom-studios.com/), [Penguin Random House](https://www.penguinrandomhouse.com/), [Comic Book Roundup](https://comicbookroundup.com/) and [Comic Book Treasury](https://www.comicbooktreasury.com/). Clear rights for the cached thumbnails before public distribution.

The checked-in snapshot runs without a private archive login. Rebuild topics and credits with python apps/api/import_archive.py ranger-archive.zip and the guide with python tooling/reference.py ranger-archive.zip. To refresh cast data, run python tooling/actors.py ACTOR_JSON_DIRECTORY SAVED_DIRECTORY_PAGES with lxml installed. Review any identity matches and conflicting dates before committing. Birthday values use YYYY-MM-DD or MM-DD. Six disagreements are withheld. Links are historical directory leads and do not establish account ownership.

Sources include [Morphin Legacy birthdays](https://morphinlegacy.com/legacy-database/ranger-birthdays/), [actor accounts](https://morphinlegacy.com/legacy-database/official-ranger-social-media-database/), [Ranger Central](https://www.rangercentral.com/), [GrnRngr](https://www.grnrngr.com/), [Lightning Collectors](https://lightningcollectors.com/) and the sources linked on each record. Episode metadata and poster references include [TVmaze](https://www.tvmaze.com/api) data under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). Adapted TVmaze data retains that license. Artwork, product photos and trademarks belong to their respective owners. The starter code license does not cover third-party assets. Check reuse permissions and replace external images with authorized hosting before public distribution.

## Read-only web preview

Use Node 24 and Bun 1.4.5. Build with `NEXT_PUBLIC_PREVIEW=1 NEXT_TELEMETRY_DISABLED=1 bun run --cwd apps/web build` and start with `bash tooling/preview.sh`. Port 8787 is internal. The preview has an in-memory database, enforces read-only API access, and has no public staff setup route. It serves a snapshot of public Journal posts. Refresh that file with `bun tooling/export-preview.mjs` while the local CMS is running and review changes before committing.

This mode is for browsing only. For a community launch follow the persistent setup above without preview flags. Verify artwork permissions and provision persistent backups and email first.
