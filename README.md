# Power Rangers Samurai 3D Simulator (Mobile PWA)

A full-screen 3D mobile web game and Progressive Web App (PWA) built with Three.js, Vite, and Web Audio API.

## Features
- **All 6 Samurai Rangers**: Red (火 Fire), Blue (水 Water), Pink (天 Sky), Green (木 Forest), Yellow (土 Earth), and Gold (光 Light).
- **Interactive Samuraizer Kanji Morpher**: Draw elemental Kanji symbols directly on your phone screen to Morph, switch Rangers, or trigger Super Samurai Mode.
- **3D Combat & Power Disks**: Virtual thumbstick + 4-hit Spin Sword combos, elemental Disk Spin attacks, and collectible Power Disks (Beetle, Swordfish, Tiger, Black Box).
- **Three 3D Stages**: The playable Shiba House Dojo features the uploaded Stylized Dojo model with solid walls, climbable stairs, and an accessible interior, alongside expanded Panorama City Plaza and a connected Sakura Trail world linking both districts. The Dojo corners and Sakura Trail use the supplied three-variant cherry blossom tree model, with solid trunk collision. The standard Red Ranger gameplay model uses the uploaded skinned GLB, with the existing Spin Sword/Power Disk attached to the rigged right-hand bone. Idle, Walk, Run, and Attack clips are wired to gameplay; the Run cycle gets a ninja-style arms-back pose with the sword trailing behind, and Jump is included for a future jump control. The gameplay camera uses a trailing third-person view and recenters behind the Ranger, with adaptive mobile render scaling for smoother play. Panorama City has a sunlit tiled plaza, soft blue sky, distant windowed skyline, and instanced green trees inspired by the supplied reference; Ranger suit materials have a restrained satin highlight. Other Rangers, civilian Red, Super Red, and the menu formation keep their existing models.
- **Free-roam exploration**: Start or resume directly into the connected stages without monster waves. Automatic, saved-session, and manual wave spawning are suppressed, while the existing attack, special, dash, and Megazord controls remain in the HUD. The playable Ranger ragdolls on a hard collision or significant fall, then automatically recovers; no separate ragdoll button is required.

## Run Locally
```bash
npm install
npm run dev
```


## Third-party asset attribution
- “Stylized Dojo” by L. Virolainen, sourced from [Sketchfab](https://sketchfab.com/3d-models/stylized-dojo-a1386bb6ee5f4f2fa2123f46586a7936), licensed under [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). The model is included in the playable Dojo stage; its scale and orientation were adjusted for the game.
- “Cherry Blossom Trees” by Jagobo, sourced from [Sketchfab](https://sketchfab.com/3d-models/cherry-blossom-trees-f69be55d2e4f4f73b568ebb185bd8496), licensed under [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Its three tree variants are separated from the sample scene, then scaled and rotated for the game.
