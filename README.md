# Visual Syndicate

React and Vite frontend, Express on Node.js, and PostgreSQL for project enquiries. The site includes Home, Projects, Devices, Team, Pricing, Contact and a protected Studio admin panel. All fonts and artwork are local. No third-party API subscription is required.

## Run on your computer

Install Node.js 22.14+ or 24 LTS. Open a terminal in the folder containing this README, then run

```sh
npm ci
npm run setup
npm run build
npm start
```

Open http://localhost:3000. For development use `npm run dev` instead of the last two commands. Refresh after editing. Keep the dev server on your own computer. Run `npm test` to test the API against a separate temporary PostgreSQL database.

## Where to look when debugging

Start with the feature in the table. All paths are relative to `src/`.

| Feature | Files |
| --- | --- |
| Routing, navigation and catalogue loading | `main.jsx` |
| Shared page layout, links, filters and catalogue context | `Page.jsx` |
| Default content and shared service and link rules | `catalog.js` and `catalogFields.js` |
| Homepage, showreel and projects gallery | `pages/Portfolio.jsx` |
| Devices, team, pricing and contact | `pages/Devices.jsx`, `pages/Team.jsx`, `pages/Pricing.jsx`, `pages/Contact.jsx` |
| Homepage process | `ProductionLine.jsx` controls playback and `ProductionScene.jsx` draws the SVG |
| 3D collection, controls and rendering | `Gear.jsx`, `GearStage.jsx`, `gearMeshes.js` and `turntable.js` |
| Lens pairing, mount rules and assembly | `Pairing.jsx`, `lensCompatibility.js`, `meshes/assembly.js` and `pairing.css` |
| Cameras, lenses and the DJI microphone kit | `meshes/cameras.js`, `meshes/lenses.js` and `meshes/microphone.js` |
| Microphones, lights, flashes, drones and gimbals | `meshes/audio.js`, `meshes/lighting.js`, `meshes/flashes.js`, `meshes/drones.js` and `meshes/gimbal.js` |
| Shared geometry, displays and exploded views | `meshes/primitives.js` and `meshes/parts.js` |
| Equipment descriptions and specifications | `gearData.js`, `lenses.js` and `equipment.js` |
| Studio access, inbox and collections | `Admin.jsx` |
| Studio forms, uploads and dialogs | `AdminEditor.jsx` and `AdminOverlay.jsx` |
| Base styles, breakpoints and animation styles | `style.css`, `responsive.css` and `effects.css` |

## Studio admin

Open /admin or select Studio admin in the footer. On Node, unlock with the generated ADMIN_API_KEY from .env over localhost or HTTPS. The panel keeps the key only in memory for that tab. Use Lock when finished. The admin pages work on phones and desktops.

- Enquiries shows all submissions, newest first. Search by name, email, reference, service or brief. Select a submission to see its details and open a reply in your email application.
- Team lets you publish a name, role, short biography and optional photograph. The first member is the lead profile. Optional HTTPS links to a portfolio, Instagram and LinkedIn appear below each bio. Clear a field to remove its link.
- Devices groups equipment by category. Clear Show sample label when confirming real inventory.
- Projects accepts a cover image, project description, category and optional HTTPS link to a film or gallery. New projects appear first. The homepage features the first three, and the silent montage uses up to four.
- Pricing takes an integer price in rupees and one deliverable per line. Changes also update the service options on the contact form. Past submissions keep their original service name.

Choose Save changes to publish an edit. Removal requires confirmation and discards the attached upload. The server rejects outdated saves if another tab changed the catalogue first. Reload that tab before editing again.

JPG, PNG and WebP files up to 15 MB are resized in the browser. Back up .uploads and PostgreSQL together. Use a persistent volume for uploads. Neither the content records nor enquiries are committed to source control.

## Read project briefs

Leave the server running. In a second terminal in the same directory run

```sh
npm run enquiries
```

This lists the latest 50 submissions as JSON. Use `npm run enquiries -- 50` for the next page. No email is sent automatically. Treat names, email addresses and briefs as private.

The setup script creates a random 256-bit ADMIN_API_KEY in .env and preserves any existing .env. Use a password manager or hosting secret manager for production. Keep the key out of frontend builds, screenshots, source control and public URLs. Only enter it on the trusted admin page. To rotate the key, replace it in the server environment with a fresh 64-character random hexadecimal string and restart. Any clients must use the new key.

- POST /api/enquiries accepts JSON with name, email, service and brief. The brief must be 10 to 3,000 characters. `servicesFor` in `src/inputValidation.js` lists the available services using the current pricing catalogue. Successful requests receive a UUID and timestamp.
- GET /api/admin/enquiries?offset=0 requires X-API-Key and returns up to 50 enquiries. Missing or invalid keys receive HTTP 401. Each process limits submissions and failed admin authentication attempts independently to eight per minute per IP.
- The private hosted preview and local Node app have separate data. The preview uses a Worker, D1 and R2. Open /admin as the owner while the site is private. The first signed-in admin session binds a stable account ID. Check that binding before enabling any other visitors. A hosted STUDIO_OWNER_ID override must refer to the platform’s site-scoped identity. The Node app uses PostgreSQL and the private read API. Switching databases does not transfer existing records.

## Input handling

The contact form, Studio editor and inbox search use `src/inputValidation.js` in the browser and again on the server. Only the fields for the selected section are saved. Text fields accept plain text, preserve punctuation and normalize line endings. Keep using React text nodes for stored text. Check external links and local image paths with the helpers in `src/catalogFields.js` before rendering them, including records written by earlier clients.

Keep SQL statements in `server/postgres.js` parameterized. Pass user values separately from SQL, including search terms, limits and offsets. The inbox accepts search terms up to 100 characters, limits from 1 to 50 and nonnegative integer offsets. Run `npm test` to exercise these rules on a disposable database.

## PostgreSQL and deployment

With DATABASE_URL blank, a single Node process runs embedded PostgreSQL via PGlite. Data is kept in .data. Preserve this folder across restarts and do not run multiple processes against it.

For a public deployment create a PostgreSQL database and set DATABASE_URL in your host's secret manager. Use your provider's TLS configuration and a database role that can provision the schema, or follow the restricted-role setup below. Set ADMIN_API_KEY and PORT in the server environment. Run npm ci and npm run build, then npm start. Serve the Node app behind HTTPS. Only set TRUST_PROXY_HOPS when you know the number of trusted reverse proxies. Configure backups, edge rate limiting and a retention policy for enquiries before public use. Never serve the source directory as static files.

### Upgrading Studio

Check package names in Studio after upgrading. Pricing and Contact hide packages whose names fail the current plain-text rules. To restore one, edit the name in Studio and save it. The original record stays in the database until you edit it.

An already-open quote form can still submit an exact single-line legacy package name while it exists in Studio. The server uses the stored name. If the package has been removed or renamed, the API prompts the visitor to choose **Custom project** and send again. The form retains their brief.

Briefs support literal editing cues for fade, zoom, cut, dissolve, wipe, hold, pause, pan and tilt. Fade and zoom can include in or out. Other tag-like text is rejected. Use square brackets for other cues. Inbox search treats queries as literal text so it can find these cues and old package names.

Studio validates the entire entry on every save, including a cover change. Correct any legacy fields that fail validation before saving. Package labels containing control characters require correction even for older quote forms.

For a restricted runtime role, have the database owner provision the tables and the `enquiries_created` index from `server/schema.sql` before startup. On an existing installation the table owner must also run `ALTER TABLE studio ADD COLUMN IF NOT EXISTS gear text` once. Grant the runtime role schema usage, SELECT and INSERT on `enquiries`, and SELECT, INSERT and UPDATE on `studio`, including `gear` for column-specific grants. With those objects in place startup skips schema changes and checks all three permissions on `studio.gear`. Verify a catalogue read and a disposable Studio edit with the runtime role on staging before switching traffic.

Include `studio.gear` in backups. It holds specification links, model associations for renamed Ronin entries and additional built-in equipment when the main catalogue would exceed 1,500,000 bytes.

Edition 7 adds the DJI RS 4 once, even if Studio removed the generic gimbal sample earlier. It replaces an untouched sample and keeps edited samples. A matching Studio Ronin in Motion keeps its original ID, description, image and link override. To correct an inferred match on a custom entry, change its category or give it another known model’s name. The built-in RS 4 keeps its model through renames like other built-in equipment. To replace it with another product, remove it and add that product separately. Deleting the RS 4 in Studio keeps it out of the catalogue.

### Rolling back the Devices update

After Studio saves a catalogue with gear edition 7, keep the matching API and its source dependencies available. Earlier servers can read the records but may reject edits with HTTP 413 near the storage limit because they count newer devices against the main payload.

1. Back up PostgreSQL and uploads together. In a separate checkout of the previous web client (`efdbd90`), copy the entire `src/pages/` directory and `src/Gear.jsx`, `src/Admin.jsx`, `src/AdminEditor.jsx`, `src/AdminOverlay.jsx`, `src/catalogFields.js`, `src/inputValidation.js`, `src/main.jsx` and `src/style.css` from this release into the same locations before building. This preserves input, image and project link checks in the public pages, guards against stale responses and lets Studio distinguish a typed URL from a default.
2. To roll back the interface, deploy only that build’s `dist/client` directory alongside the current Node server. Keep the server’s `src` files, database and uploads in place. The previous viewer shows a plain RS 4 card with the Studio link or the default DJI specifications link.
3. Reload open Studio tabs. On a staging copy, verify an edit and reload the catalogue to check that the devices and their links remain intact. Confirm that Portfolio still hides a saved HTTPS link longer than 1,000 characters and Pricing offers only packages available in Contact.

If you already deployed the unmodified previous form, it sends a prefilled DJI link automatically. It cannot tell the server that you deliberately retyped that exact prefilled value. Use the rebuilt form above to save it as an override. To keep that link when changing to a different device in the old form, save the correction first, then enter the URL in a second edit.

#### If the server must also return to edition 5

The edition 5 server and client lack this release's input and destination checks. Use the following recovery procedure only in an isolated environment. Restore the current protections before reopening public access.

Use the compatibility patch in a clean checkout of the edition 5 release (`f1bae97`). It gives the older writer the default storage allowances for the 17 new devices. It keeps the existing limit on user content and leaves edition 5 catalogues at edition 5.

Set `release` to the local path of a separate checkout of this edition 7 release. From the clean edition 5 checkout, run

```sh
git apply --check "$release/scripts/edition-5-writer.patch"
cp "$release/src/equipment.js" src/equipment.js
cp "$release/src/gearData.js" src/gearData-v7.js
cp "$release/src/main.jsx" src/main.jsx
cp "$release/src/AdminOverlay.jsx" src/AdminOverlay.jsx
cp "$release/src/style.css" src/style.css
git apply "$release/scripts/edition-5-writer.patch"
npm ci
npm test
npm run build
```

Stop if the patch check fails. Deploy the rebuilt client with the patched `server/studio.js`, `src/equipment.js` and `src/gearData-v7.js`. The last file lets the older server apply the same model correction rules without replacing its catalogue loader. Test a Studio save and reload on a staging copy of the upgraded database before deploying. If an unpatched rollback has already blocked edits, deploy the compatible build or restore the current API and reload Studio. Neither recovery path requires deleting equipment or replacing the catalogue.

## Artwork and motion

The first run uses seed data from src/catalog.js. After the first edit the database is authoritative. The original logo, banner and poster are in public. The homepage collage and three labelled studies were generated for this design. Replace sample entries through Studio admin before a commercial launch.

`src/motion.jsx` and `src/cinematic.jsx` use Anime.js for page transitions and interactive effects. The supplied transition reference inspired the page shutter, waveform and layered lens. The source video and its audio are not distributed.

On the Devices page, `src/GearStage.jsx` handles the viewer controls. `src/gearMeshes.js` builds the 3D models with Three.js, and `src/turntable.js` draws them using Canvas 2D. The same interactive viewer works with WebGL disabled.

Choose **Motion**, **Sound**, **Lighting** or **Drones** and select a thumbnail. Use **Exploded view** to separate the illustrated parts and **Reassemble** to put them back together. Drag or press the arrow keys to rotate. Press Home while the canvas has focus to reset the view. The link `/devices?category=Motion&model=dji-rs-4` opens the DJI RS 4 gimbal.

Open `/devices?view=pairing` or choose **Pair lenses**. The URL tracks the selected camera and lens. Use **Detach lens**, **Mount lens** or **Replay mount** to inspect the connection. Reduced motion skips the transition and hides replay.

New category links preserve the Studio label's capitalization, as in `/devices?category=Pairing&exactCategory=1`. Older category links without `exactCategory=1` still use the first case-insensitive match.

Older preview URLs with `category=pairing` and a nonempty `lens` still open the pair viewer. Without a lens, the category link behaves like any other collection filter, even when Studio renames or removes that category.

If a selected model leaves the catalogue, the viewer keeps the original link and shows an available alternative when possible. Choose **Use this pair** to save the alternative in the URL.

Pairings illustrate physical fit. Check sensor coverage, recording modes and firmware separately. The Nikon F and Canon EF lenses in the catalogue require adapters. See [Nikon FTZ](https://www.nikonusa.com/p/ftz-ii-mount-adapter/4306/overview), [Tamron A032 firmware](https://www.tamron.com/global/consumer/support/download/firmware/a032/nikon_f/) and [Canon EF–EOS R](https://www.usa.canon.com/shop/lenses/lens-accessories/p/mount-adapter-ef-eos-r).
