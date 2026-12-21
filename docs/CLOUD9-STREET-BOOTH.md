# Một vòng Sài Gòn | A lap around Notre-Dame

**Full game:** https://dankezo.github.io/sai-gon-pixel-core/
**Quick booth route:** https://dankezo.github.io/sai-gon-pixel-core/?booth=ducba

The original five-chapter game remains the project. The booth route uses its actual **Nhà thờ Đức Bà** map, street movement, landmark stamp, and in-game lens. Walk from the west side, collect the Notre-Dame stamp from its landmark card, take an optional photo, then reach the east exit. The timer starts after the street scene loads, and the round ends after at most 90 seconds. Replay starts fresh. Photos are scene captures kept only for the current round; the booth does not read or write the normal game's save, does not open the camera or portrait uploader, and needs no account.

## Judge tes
1. Open the booth link and start. Desktop: arrows/A or D, E to interact, C for the in-game lens. Mobile: use the on-screen directions and action button.
2. Walk right to the landmark sign and confirm the stamp. Use the lens if you like; close it to keep walking.
3. Continue right to the finish. Select replay and check the stamp/photo counters reset. To review the full adventure, follow the link on the result screen.

## Developmen
Run `npm ci`, `npm test`, and `npm run build` with Node 24. For an interactive local run, use `npm run dev` and add `?booth=ducba` to the served URL. The booth route is separate from the default start and does not use the test/debug URL. The rules tests include a crossing of the real map using the original World movement and its sign and photo positions.

The booth direction logic in src/booth-direction.ts was edited in JetBrains PyCharm. It points back to the landmark if a player overshoots. Node provides the automated test runner. The independent Fishing with Trích build remains at its old URL but is not the featured booth route.
