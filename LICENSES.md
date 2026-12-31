# Third-party work and licenses

## Skeleton model
"Skeleton" by Diego Luján García ([sketchfab.com/diegoluga](https://sketchfab.com/diegoluga)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The model was modified: split into bones, given joints, compressed, and shading data was computed from it (`data/skeleton.js`, `data/shading.js`). Lighter versions for small views were made with [meshoptimizer](https://github.com/zeux/meshoptimizer), MIT (`data/detail.js`).

## Motion recordings (`data/motions.js`)
- CMU Graphics Lab Motion Capture Database, [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu). The database was created with funding from NSF EIA-0196217.
- Some clips come from [Mixamo](https://www.mixamo.com) (Adobe) and are subject to Adobe's terms.

The recordings were adapted to this skeleton and compressed.

## Fonts
- Fredoka SemiBold (`data/font.js`), Copyright 2016 The Fredoka Project Authors (https://github.com/hafontia/Fredoka-One), [SIL Open Font License 1.1](https://openfontlicense.org). Converted to JSON for 3D text.
- Manrope, loaded from Google Fonts, SIL Open Font License 1.1.

## Libraries (loaded from a CDN)
- [three.js](https://github.com/mrdoob/three.js), MIT
- [cannon-es](https://github.com/pmndrs/cannon-es), MIT
- [mp4-muxer](https://github.com/Vanilagy/mp4-muxer), MIT
