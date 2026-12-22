# Hello, new world.

The question behind the opening is how someone who rushes to explain an idea might find somebody else wondering about it. The English and Chinese paragraphs share an index. The text draws on Domi’s draft and his earlier [Hello World!](../articles/substack/hello-world.md). The text-only reading pace is estimated. The 69-second English narration adapts the essay for speech. The first 14 lines use a local Qwen3-TTS voice clone based on Domi’s own recording. The last line comes from the recording itself. The button and player disclose the clone. The 15 captions in green-app/src/data/voiceNote.ts follow the audio clock independently of the bilingual essay.

## Design decisions

- [Derek Sivers](https://sive.rs/) gives readers a short introduction with direct routes into his writing. [Bruno Simon](https://bruno-simon.com/) makes exploration itself part of his portfolio. The letter can be skipped from the first screen, and the visual map has an equivalent linked index.
- [Next.js static export](https://nextjs.org/docs/app/guides/static-exports) keeps both complete letters available as HTML. The existing archive and section links stay in place.
- [D3 tidy trees](https://d3js.org/d3-hierarchy/tree) suit a nested hierarchy. Here a project and its write-up can point to the same page. The map merges those entries by local URL and separates three types of work vertically. Each matching item gets an equal angular interval on its layer. Apparent size indicates depth only. Search and rotation recompute the projection.
- [React Three Fiber’s on-demand rendering guidance](https://r3f.docs.pmnd.rs/advanced/scaling-performance) informed the decision to avoid a continuous render loop. Three.js rotates 3D coordinates and SVG renders the links. The opening drawing varies with paragraph number. It is ornamental and represents no measured signal.

## Cutover

1. Review the green branch locally. Check both letters, paragraph timing, navigation, filters, archive and existing study routes. Verify cue timing, pause, seeking and language switching before release. Keep the other language text-only.
2. Get Domi’s approval for the specific candidate. Check that master and origin/master still match the production base. If production moved, reconcile the source and rebuild from the latest production export with `scripts/blue-green-deploy.sh promote-green`. Recheck retained assets and the pages before approval.
3. Fast-forward master to the approved candidate and push master. Verify the Pages deployment, both language routes and their canonical links, the map and the outgoing asset references against the live domain.
4. If rollback is needed, revert the candidate on master with the release assets retained for cached clients and run the asset checks before pushing. The wrapper’s rollback-blue command would restore the much older Pelican homepage.
