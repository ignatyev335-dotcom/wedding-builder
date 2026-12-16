# Engravure / Vowly landing

Only the envelope and cover-reveal chapters use this take.
The Blender script builds a physical tabletop, animates the fold and cotton
print, and renders one camera path in Cycles. The portrait uses the existing
fictional Vowly cover asset. No paid rendering APIs, external media, or runtime
Blender dependencies. Later chapters remain live WebGL.

    blender -b -t 8 --python scripts/film/render-engravure.py -- --res 800 --samples 28 --threads 8 --output /tmp/vowly-engrave --name take --animate

Frame 1 is the closed still, frame 19 is the wide tap state, frame 44 is the
close-up. Encode forward and reversed silent H.264 / 4:2:0 files with front-loaded
MP4 metadata. Both are played forward by the browser. The backwards encoding
avoids browser-specific negative playback and expensive per-frame seeking.

Runtime files are in public/vowly/landing/film: engravure-{closed,ajar,open}.webp
and engravure-{forward,reverse}.mp4. Verify at 390px and 1440px with GPU, reduced
motion and blocked video to check continuity and the poster fallback.
