# Hello, new world.

The question behind the opening is how someone who rushes to explain an idea might find somebody else wondering about it. The full English and Chinese letters have paired paragraphs. The English guide uses a shorter spoken adaptation. The text draws on Domi’s draft and his earlier [Hello World!](../articles/substack/hello-world.md). The default one-minute reading, “What if…?”, uses the Ryan preset in Qwen3-TTS CustomVoice with original synthesised tones. It uses no reference recording. The optional 52-second reading at `/?voice=domi` uses the approved “I love that second” cut. The first two lines and closing come from Domi’s original recording. The middle uses his local Qwen3-TTS clone. English and Chinese captions share the same audio clock. The full letters remain available separately.

At 26.83 seconds in the narrated cut and 24.69 seconds in Domi’s cut the visitor can drag the pair horizontally or use the separation slider. The illustration compares circular orbits for two stars of one solar mass each. For separation a in AU, the period in years is √(a³/2) by [Kepler’s third law](https://openlearninglibrary.mit.edu/courses/course-v1:MITx+16.00x+2T2019/courseware/89afcc2356ec40b08ad327c3bf8c1523/92be43c56b7049619b2e8da423afd6b6/3). Six screen seconds represent a year. The stars are drawn larger for visibility. This compares separate orbits and does not simulate an inspiral. The map comes into view as playback ends unless the visitor prefers reduced motion or is using the star control.

## Design decisions

- [Derek Sivers](https://sive.rs/) gives readers a short introduction with direct routes into his writing. [Bruno Simon](https://bruno-simon.com/) makes exploration itself part of his portfolio. The letter can be skipped from the first screen, and the visual map has an equivalent linked index.
- [Next.js static export](https://nextjs.org/docs/app/guides/static-exports) keeps both complete letters available as HTML. The existing archive and section links stay in place.
## What changed after review

I treated three spare rings as evidence of minimalism. That was a mistake. The rings told a visitor the format of a work before giving them a reason to open it. The present design puts a question between the map and each subject.

- The [Smithsonian account of Arata Isozaki’s exhibition on ma](https://www.si.edu/exhibitions/ma-spacetime-japan-event-event-exhib-5197) treats space and time together. Here the pause around the active line and the interval before the next one play related roles.
- [Kenya Hara on MUJI](https://www.muji.com/my/flagship/huaihai755/archive/hara.html) describes how an open image can leave room for the viewer. We carry the same landscape from the letter into the index, where it gains a navigational purpose.
- [Naoto Fukasawa’s account of Without Thought](https://naotofukasawa.com/about/) starts with everyday behaviour. A reader’s first scroll interrupts the voice. A reader has to choose to resume.

These are design interpretations. The mountain imagery is our own choice. Three.js projects six ridges at different depths. Each work has one primary topic. Narrow screens use the ridge buttons and linked list in place of individual points. Projects sharing a URL with an essay appear once. Height and depth carry no score. The astrophysical simulation has its own scene and time scale.

At 1366 × 768 the old full-screen sidebar offered 269 pixels for 904 pixels of content. Separate catalogue and chart columns allow the plots to share the scene’s height. Keep scientific notes available below. Measure the bottom edge of both charts on both routes whenever changing the header.

## Review and learning

[Try three predictions](reading-the-landscape.html). The automated counterpart is [the browser check](../green-app/tests/openingInteraction.mjs). Serve the root export locally with byte range support and run it with Node from green-app. Set SITE_URL and CHROME_PATH for another address or browser installation.

**Did the circle expand, or did the task merely complete?** It expanded. The earlier review considered visual sparseness. We can now test who controls the pace and whether two changing signals can be compared without switching views. The browser checks cover interruption, caption fit, linked topics and chart bounds.

**djdj** My hypothesis is that six questions help a newcomer choose a path. Can Domi find the person or idea he hopes a visitor will discover, without first knowing the content format?

## Cutover

1. Review the green branch locally. Check both letters, paragraph timing, navigation, filters, archive and existing study routes. Verify cue timing, pause, seeking and language switching before release. Keep the other language text-only.
2. Get Domi’s approval for the specific candidate. Check that master and origin/master still match the production base. If production moved, reconcile the source and rebuild from the latest production export with `scripts/blue-green-deploy.sh promote-green`. Recheck retained assets and the pages before approval.
3. Fast-forward master to the approved candidate and push master. Verify the Pages deployment, both language routes and their canonical links, the map and the outgoing asset references against the live domain.
4. If rollback is needed, revert the candidate on master with the release assets retained for cached clients and run the asset checks before pushing. The wrapper’s rollback-blue command would restore the much older Pelican homepage.
