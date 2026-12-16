# Facial geometry and animation

The runtime ships the packed meshes and materials. You only need this procedure when changing a head, a morph or a texture.

The four articulated characters use Innerscene’s rigs. For the other 28 fictional attendees we keep the ears, hair, skull and clothes of each [Mint character](https://mint.gg/free-3d-models/collection/casual-people/realistic). Each face combines adult shapes from the [MakeHuman base mesh and targets](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) with materials and fitted parts from the [system asset pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html). The [asset license](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md) covers the data. The importer and shaders are specific to this project.

## Rebuild the facial surfaces

Use Node.js 22 and install the package dependencies. Run the commands in the project root. They download the CC0 input data to an ignored working folder. They use the checked-in guest meshes, garment textures, measured eye centers and glasses widths.

```sh
mkdir -p tmp/heads
(
  set -eu
  cd tmp/heads
  rev=a8bc2d54ff0ac92e78ff71431b1023eda42bf482
  curl --fail --location "https://codeload.github.com/makehumancommunity/makehuman/zip/$rev" --output mh.zip
  unzip -oq mh.zip '*/makehuman/data/targets/*/*.target' '*/makehuman/data/3dobjs/base.obj' '*/LICENSE.md'
  ln -sfn "makehuman-$rev" makehuman-master
  cp makehuman-master/makehuman/data/3dobjs/base.obj base.obj
  curl --fail --location 'https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip' --output assets.zip
  shasum -a 256 -c <<'HASH'
8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c  base.obj
b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107  assets.zip
HASH
  unzip -oq assets.zip 'skins/*' 'eyes/*' 'eyebrows/*' 'eyelashes/*' 'teeth/*'
)
node tools/skin-atlas.mjs
node tools/skin-capture.mjs
AMBIENT_SAMPLES=256 node tools/head-bake.mjs
node tools/lashes.mjs
node tools/eyelids.mjs
node tools/beard.mjs
node tools/visemes.mjs
node tools/guest-groom.mjs
node tools/hairline.mjs
node tools/eyebrows.mjs
node tools/people-distance.mjs
node --test tests/face-geometry.test.mjs tests/groom.test.mjs tests/discussion.test.mjs tests/guest-distance.test.mjs
```

## Skin, hair and lighting

The following tools use the shipped rig files and guest textures. No further downloads are needed. The last two commands use Chrome and start an isolated local server with external access blocked.

```sh
node tools/skin-detail.mjs
node tools/roots.mjs --build
node tools/hairline.mjs
node tools/eyebrows.mjs
node tools/groom.mjs
AMBIENT_SAMPLES=144 node tools/portrait-light.mjs
node tools/attire.mjs --regions
node tools/catchlight.mjs
npm run test:portraits
```

* `skin-detail.mjs` packs the slope of a tileable height field, pigment and freckles. Its scale is 9.375 texels per millimetre in the undistorted eye frame. The shader filters these channels as the camera moves back.
* `roots.mjs` evaluates the coverage of the original hair over a cylindrical projection of each scalp. Four measured root maps and two tiles of fibres and curls share a texture with 32 rows of lock shapes in `roots.webp`. Hair highlights and individual strands track the head and its original materials through the entire pose.
* `hairline.mjs` traces the forehead at 384 angles. It stores the height and local pigment of the roots, with a correction for light from the forehead at the temples. This occupies the row between the eyelid motion and the resting lid margins in the facial motion texture.
* `groom.mjs` and `guest-groom.mjs` form curved strips against the measured scalp and hair. Each strip inherits the pose of a nearby vertex. `strand-guide.mjs` traces the direction of the scalp fibres so that the two lobes of the moving highlight follow each haircut. `crown.mjs` rounds the guest hair silhouette while retaining the original UV seams.
* `ear-detail.mjs` subdivides ear patches from the same CC0 mesh. It stores smooth normal and occlusion data in the four unused tiles of the temple texture. The shader registers them against both profiles for the 14 models with visible ears. The original silhouette stays in place under glasses, hair and hats.
* `eyebrows.mjs` traces individual strips on the finished guest faces. The density and direction at the brow follow the same chart and measured arch in `content/brows.json` that the game uses. The forehead hairs follow the curved parting on the scalp. The cap and tightly curled style use their own edges.
* `catchlight.mjs` captures light from the venue before tone mapping, with the crowd disabled. It packs ten panoramas into `reflections.webp` for the corneas and glasses.
* `portrait-light.mjs` computes diffuse occlusion on the skin using the opaque parts of the hair, eyes and face. All three levels of each articulated rig use the same lighting measurements. The separate light data has one byte per original vertex.
* `attire.mjs --regions` updates the clothing, exposed skin and long hair regions in bind space using the shipped meshes. The pixel shader compares the photographic color with the measured fabric color to locate the actual sleeve and collar. Running this tool without the flag also rebuilds the full material maps from the original Mint files.

## Attention

`attention.ts` calculates a standing guest's response to a visitor in the frontal field of view. A wall or display panel between them blocks the look. Sightlines, the delayed head turn and glasses share the pose and the visitor's position. In a conversation the target shifts back to the other participant. The timing is independent for each guest. The first-person camera, shadow and reflection passes use the same instance data.

## Geometry

1. `head-source.mjs` applies the proportion and expression targets and fits the eye, eyelash and dental meshes to each character.
2. `head-fit.mjs` constructs a local frame in millimetres from two measured eye centers. It finds a connected patch on both meshes while preserving the source UV seams.
3. `face-shell.mjs` matches the boundary loops, projects the outer skin back onto the original head and keeps the eye and mouth rims free to move.
4. `skin-capture.mjs` projects the original appearance onto an atlas and stores a gradual transition at the temples and jaw in its alpha channel. `skin-atlas.mjs` packs the face materials and strand coverage.
5. `head-bake.mjs` measures the exposed corneas and glasses clearance, estimates occlusion, and quantizes the rest pose and expression offsets. The output consists of `static/people/faces.bin` with offsets and color data in `content/faces.json`.
6. `lashes.mjs` replaces the original eyelash shapes in that output with curved fibres. It follows the moving lid at rest, at half blink and when fully closed. The same step uses `enamel.mjs` to fit rounded incisors, lateral teeth and corner teeth to the upper and lower arches. It narrows the gap between relaxed lips before placing the tongue behind the incisors with `tongue.mjs`. `eyelids.mjs` traces both borders of the visible cornea in three poses. Two rows of 384 samples per head encode both resting edges, their displacement during a smile and a blink, and the distance from the tear duct. `lid-profile.mjs` applies the same cheek and lid lifts as the vertex shader. The tear film follows the lower margin. The limbal ring stays fixed when the pupil adapts to the new light.
7. `beard.mjs` generates eight styles using the assembled heads. A cylindrical projection holds root color, short hair and occlusion. The 3D locks store a source vertex and two displacements sampled on the animated skin. `src/world/beard.ts` uses the same choice of style and texture at each detail level.
8. `src/world/faces.ts` keeps the seam attached to each original model. The walker uses the original bone influences, and the seated animation uses the closest rigid transform between the two head poses. The shader in `src/world/eyes.ts` applies the expressions and eye movement for nearby instances.

The alternate index buffers in `people/distance.bin` suit four distances. `people-distance.mjs` keeps the moving face boundary and does not join disconnected texture islands. Each pose has separate batches for the very closest person, other nearby people, the crowd and distant silhouettes. Zoom expands these ranges. The floor reflection uses a lighter surface with the same pose and name badge. The geometry tests check the facial boundary, open and closed eyes, speech and texture seams at the middle distance. The portrait test compares both meshes at 84 angles and poses.

The proportions of an instance seed its complexion and hair color in `src/world/appearance.ts`. The same calculations run on both mesh resolutions. The inspection viewer accepts an optional `appearance` array with values for age detail, skin pigment and gray hair, each between 0 and 1.

The expression shader lifts the cheeks and the lower lid when the corners of the mouth turn up. `src/world/creases.ts` adds small folds at the eye, cheek, brow and mouth, with the surface slope and the color filtered at the width of a pixel. `src/world/dermis.ts` samples a broader field of reflected light on exposed skin than on the eyes or lenses. The inside of the lip receives less light while the mouth is closed.

People facing one another within speaking distance share a clock in `src/world/discussion.ts`. A solid obstacle blocks pairing. Each partner takes a turn, pauses and listens. The lectern, seated audience and walking animation use separate controls.

Speech in the crowd uses three additional shapes for lip rounding, stretching and compression. `tools/visemes.mjs` evaluates them in each fitted face and holds the outer seam still. It also moves each whisker with the skin triangle beneath its follicle. A record in `visemes.bin` begins with two little-endian unsigned 16-bit fields for head index and vertex count, then a 32-bit count of moving vertices. Each moving vertex has a 16-bit index followed by three signed displacement triples at 13 steps per millimeter. At load time, the unused alpha bytes of the smile and jaw texels point to these poses. The AI guide uses the separate timed speech track for the presenter.

The face binary has a 32-byte record per added vertex. Positions are signed little-endian 16-bit integers with 16 steps per mm, followed by the source index, three normal components and a material ID. The next eight bytes give UV coordinates, closed-lid normals and an edge flag. Three groups of four bytes store blink, smile and speech offsets at six steps per mm. On the lashes the speech vector is reused for the curve at half blink. The first group also stores occlusion. Two lists of unsigned 16-bit indices follow the vertex block. The first list selects original triangles to omit, and the second contains the indices for the new surface.

The geometry tests reconstruct the actual packed faces with their source heads and measure the visible skin, corneas and teeth. Run `npm run test:portraits` to render open, half-closed and closed eyes for all 32 models at three angles. The check looks for WebGL errors, visible lid motion and unintended motion in the hair. It writes a contact sheet and measurements to `tmp/portraits/`. For visual checks, start the development server and open `/tools/faces.html`. Its `show` function accepts `ids`, `angle`, `blink`, `smile`, `talk`, `gaze` and an optional `wardrobe` color. Use `fit: true` to align the guest heads on the measured eye centers. A `debug` value of `mesh`, `cover`, `original`, `source`, `suit` or `shadow` isolates the corresponding surface. The IDs −1 through −4 select the articulated characters and 0 through 27 select the other attendees.

## Presenter detail and speech

Use `node tools/rig-fringe.mjs` to trace the eyelid edges and the coverage of the eyebrows from the finished skin and eye meshes. The close-up mesh replaces the old lash and brow cards. Each strip has seven vertices. Each vertex stores a position with 64 units per mm, a material and pigment byte, four signed facial weights and two unsigned coordinates. The resulting strips sit on the moving upper lid, lower lid and brow. The original index order is preserved for the shadow pass. The detailed view uses a 32-bit index where necessary.

`node tools/presenter-bind.mjs` measures the arm and neck joints on the original glTFs used in `tools/people.mjs`. Each poster guide samples a motion capture clip, directs the gesture into the available space beside the board and shares that pose with the camera focus and shadow maps. The chapter times drive the change of gaze and the gesture.

The English animation file is generated locally by `python3 tools/articulation.py` from the final recordings and caption files. This uses the [PocketSphinx word and phone alignment API](https://pocketsphinx.readthedocs.io/en/stable/pocketsphinx.html#pocketsphinx.Decoder.set_alignment) with a pronunciation supplement for technical words. The six bytes per sample describe jaw opening, rounding, lip closure, lower-lip contact, tongue motion and spreading. There are 80 samples per second. The clock comes from the local player or the running talk in the room. The acoustic opening and rounding tracks remain available for Korean and fallback playback. These expressions are animated estimates. All four presenters are fictional.
