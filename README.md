# Ghost Studio

Pose a chrome, glass or holo skeleton ghost in your browser, set it in motion, build its scene, then save images and videos.

**[Open the studio](https://justssu.github.io/ghost-studio/)**

- Grab a bone and pull: the body follows within real joint limits
- 175 ready poses, 31 duo poses (hugs, dances, carrying, sitting together) and recorded human motion
- 65 looks (real mirror chrome that reflects the background, drawings and the other ghost, chrome, glass, metal, solid, light), flowing water with falling drops (Water and the more lifelike Water 2), your own saved looks, adjustable RGB blur
- Any color for any look: full color picker, color codes, saved and recent colors
- Always drawn at the full resolution of your screen, also while moving
- Changeable materials and backgrounds, 3D drawing, text and image layers
- PNG export up to 8K and MP4 up to 8K (HEVC above 4K), videos loop without a visible seam, autosave in the browser

No install: double click `index.html`. The libraries come from a CDN, so you need to be online.

## Files

- `js/engine`: joint engine, poses, motion
- `js/studio`: scene, materials, drawing, panel
- `js/ghost`: the ghost, grab and pull, export, storage
- `data`: skeleton, lighter copies of it for small views, shading, motion and font data

The skeleton model, motion recordings, font and libraries are the work of others: [LICENSES.md](LICENSES.md)
