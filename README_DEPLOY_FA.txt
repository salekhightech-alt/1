ISALEK.IR — SALEK HIGHTECH / GITI UNIVERSE WEBSITE PACKAGE

WHAT'S INCLUDED
- index.html: Main homepage focused on GITI VST, with a direct invitation to test the games for free.
- vst/index.html: GITI VST family and product overview.
- technology/index.html: Detailed GITI technical dossier based on the supplied GITI project package: audio engine, oscillators, LFO/modulation, FX, MAGIC, GENESIS, SPARK, PHONE, 12 mobile sensor axes, camera/hand landmarks, Gesture mapping, AI gateway, test status and wearable roadmap.
- technology/GITI_TECH_STATUS_NOTES_FA.md: source/status notes and test scope.
- games/index.html: Browser game center with embedded player and separate-open controls.
- games/the-50-lives/index.html: Original supplied GITI UNIVERSE: THE 50 LIVES build.
- games/hanas-rhythm-of-giti/index.html: Original supplied HANAS: Rhythm of GITI build.
- games/hanas-lost-dimension/index.html: Original supplied HANAS: The Lost Dimension build.
- partners/: Global company/investor portal, including company-specific pages, contact paths and Persian/English proposals.
- assets/: Shared CSS, favicon and the supplied real GITI MOTHER interface screenshot.

DEPLOYMENT TO isalek.ir
1. Back up the current public_html directory before replacing or uploading anything.
2. Upload the CONTENTS of this package to public_html, not the outer ZIP folder itself.
3. Keep index.html, assets/, vst/, technology/, games/, partners/ and .htaccess at the same level.
4. Confirm https://isalek.ir/ opens the immersive WebGL portal-drive homepage (16:9 on desktop, 9:16 on mobile).
5. Confirm https://isalek.ir/vst/ opens the VST overview.
6. Confirm https://isalek.ir/technology/ opens the technical dossier.
7. Confirm https://isalek.ir/games/ opens the game launcher.
8. Confirm https://isalek.ir/partners/ opens the global partner portal.
9. Test desktop controls: WASD / arrows, Shift boost, Space hop, E near a portal, click a portal label.
10. Test mobile controls: touch pad and optional TILT permission.

GITI STATUS RULES
- GITI MOTHER is presented as a product under development; build/self-test reports do not mean it is a finished commercial release.
- KEYHAN BASS, GITI FC and KEYHAN FX are family roadmap products unless separately released.
- The supplied project includes code for GITI PHONE, sensor input, camera/hand tracking and Gesture mapping. The page labels these as prototype / needs real-device validation where applicable.
- SPARK is documented as a sound/preset discovery system with LIKE/NOPE feedback; it is not presented as the motion controller.
- GITI BAND, RING, WATCH, GLOVE, VEST, HEADPHONES and SHOES are future hardware concepts, not manufactured products.
- The Genesis engines are described as experimental modules; integration, listening and DAW CPU validation remain necessary.
- The technology dossier separates available code, offline-tested logic, real-device validation and future roadmap.

GAMES
- All three supplied game files are included unchanged.
- HANAS: THE LOST DIMENSION loads PeerJS from unpkg.com for experimental online multiplayer; that mode requires internet and the external service.
- Test solo/local modes independently of that service.
- THE 50 LIVES includes a substantial game source and embedded assets, copied without gameplay-code changes.

TESTING PERFORMED FOR THIS PACKAGE
- 80 offline tests across 7 Gesture/Sensor/Hub/Camera/Sequencer test suites were run from the supplied GITI package; all passed.
- Main pages, game routes, assets and stylesheet were requested through a local HTTP server; all checked routes returned HTTP 200.
- Internal relative links were checked. The root '/' link is expected to resolve to index.html on the web host.
- These checks do not replace live device/browser testing, plugin-to-phone end-to-end validation, DAW listening, performance profiling or an actual upload to the hosting account.

CONTACT
ALI AGHAKOOCHAK / SALEK HIGHTECH
ali.dante90@hotmail.com
https://isalek.ir

GITI THE 50 LIVES — ONLINE MULTIPLAYER
- Updated build: games/the-50-lives/index.html (new giti_live build).
- Shared hosting relay: games/the-50-lives/relay.php.
- VPS WebSocket server: games/the-50-lives/node-server/.
- Detailed setup: games/the-50-lives/MULTIPLAYER_SERVER_SETUP_FA.txt.
- Check endpoint after deployment: https://isalek.ir/games/the-50-lives/relay.php?health=1
- The relay is included but must be uploaded; this ZIP does not deploy it to the live host.
