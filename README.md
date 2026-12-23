# Dalex Software's mill in 3D

Walk round Dalex Software's games house in your browser: Unit 3, Mercury Mill, Ancoats, Manchester, as it was in
1987. Three storeys of red-brick Victorian mill, every room and its furniture at real size, the cobbled courtyard and
the walled garden, built with [three.js](https://threejs.org/).

[![Open the mill](https://img.shields.io/badge/open-the%20mill-ffc94d.svg)](https://danielvaughan.com/dalex-mill-3d/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![License (model): CC BY-NC 4.0](https://img.shields.io/badge/License%20(model)-CC%20BY--NC%204.0-lightgrey.svg)](LICENSE-ASSETS.md)
[![three.js 0.187](https://img.shields.io/badge/three.js-0.187-black.svg)](vendor/three/)
[![No build step](https://img.shields.io/badge/build-none-2ea44f.svg)](#run-it-yourself)

**[Open the mill](https://danielvaughan.com/dalex-mill-3d/)**

![The mill from the walled garden in the golden hour](docs/images/mill-outside.jpg)

Dalex Software is a fictional 1987 software studio that makes ZX Spectrum games. This is its building, furnished but with
nobody in it, so you can see how the rooms fit together. **[See it as an estate agent's listing](docs/listing.md)**: 21
pictures, from the street to the floor plans.

## What you can do

- **Orbit** round the mill: drag to turn, right-drag to pan, scroll to zoom.
- **Show** the whole mill, or lift the floors off down to the second, first or ground floor to look inside.
- **Go to a room**: pick it from the list and the camera flies there.
- **Name anything**: hover over a desk, a shelf or a Spectrum and its name appears.
- **Change the light**: dawn, day, golden hour, dusk and night. At dusk and night the rooms' lamps come on and the
  windows glow.
- **Walk**: press Walk, then move with W, A, S and D and look with the mouse, at eye height on the floor that is shown.
  Esc stops. (You can walk through walls.)
- **Plan**: look straight down on a floor.

![The first floor with the floors above lifted off](docs/images/mill-first-floor.jpg)

## What is in the building

| Floor | Rooms |
| --- | --- |
| Ground | Production (the programmers' room), the Break room, Dalex Press (the book office) |
| First | The Assets landing, the Art office, the Audio room, the Meeting room, the ladies' toilet |
| Second | The Management landing, Accounts, Commissioning and design, the Founder's office, a light well, the gents' toilet and shower |
| Outside | The courtyard and the street door, the alley, the walled garden with its lawn and shed |

There are 225 pieces of furniture and equipment, each at the size and in the place the studio's floor plan gives it:
desks, chairs, telephones, filing cabinets, bookshelves, Spectrum +2s and portable TVs, the hi-fi, the tea point, the
easels and the pinboards, and the two toilets' fittings. Each is drawn from the studio's reference sheets for that kind of object (`refs` in
`data/mill.json`), at its measured size, and none overlaps another. The building has its doors, skirting, sockets,
switches, pendant lights, radiators, the old steam pipes, gutters and downpipes, and a glazed lantern over the light
well.

![Production at eye height, the stair up to the first floor at the back](docs/images/mill-production.jpg)

## What the working mill left

It was a mill before it was an office, so the building still shows it. The mill is made up, so this is how it could have
been: a small works making braid and boot laces in about 1895, with a gas engine on the ground floor and a shaft turning
under the beams of every floor. The machines have gone and the marks have not. Everything lines up: the holes in one beam
are the same height and distance as the holes in the next, and the belt went through the floor beside them.

| Look for | Where | What it was | Copied from |
| --- | --- | --- | --- |
| Bolt holes in pairs, and a nut still on here and there | West side of every ceiling beam, 4.5 m from the south wall (also 1.9 m on the first floor) | Brackets for the overhead shaft | [Kirk Mill, Chipping](https://eprints.oxfordarchaeology.com/4403/): pairs 14 in and 10 in apart; [Gun Street, Ancoats](https://eprints.oxfordarchaeology.com/5205/): hangers on one side of each beam |
| Two curved scrapes on a beam | Next to those holes, one or two on each floor | The rim of a drum on the shaft | Kirk Mill |
| A bricked-up iron box high in the west wall | Every floor, in line with the holes | The bearing for the end of the shaft | Gun Street |
| Boards across the grain, and a framed patch in the ceiling below | In line with the holes: 3.4 m from the west wall under the first floor, 2.9 m under the second | The belt that carried the power up | [Boarded belt holes at Prattville](https://commons.wikimedia.org/wiki/File:PRIMARY_POWER_TRANSMISSION_BELT_HOLES_IN_1st_FLOOR_MILL_NO._1_CEILING._WATER-POWERED_MACHINERY_LOCATED_IN_BASEMENT_RAN_LEATHER_BELTS_THROUGH_THESE_HOLES._POWER_WAS_THEN_HAER_ALA,1-PRAVI,5-25.tif); Gun Street |
| A timber lintel over newer brick | East wall, first and second floors, behind the black doors outside | The loading doors, under the lifting beam | Kirk Mill; the Ancoats photographs in the model's reference sheet |
| Old window openings, from inside | The bricked-up windows | Windows | The model already showed them outside |
| A big flat stone with six cut-off bolts | Production, by the west wall | The bed of the gas engine | Judgement |
| Round iron plates on the ceilings | Under the chimney stack | A stove's flue, up through every floor | Judgement |
| Stains and plugged holes, 72 cm apart | First-floor boards | Four rows of braiding machines | Judgement |

## Run it yourself

The page is plain HTML and JavaScript with three.js included, so there is nothing to install or build. Serve the
folder with any static web server and open it:

```sh
git clone https://github.com/danielvaughan/dalex-mill-3d.git
cd dalex-mill-3d
python3 -m http.server 8000 -b 127.0.0.1
```

Then open <http://127.0.0.1:8000/>. It needs a browser with WebGL 2. Opening `index.html` straight from the disk does
not work, because browsers will not load the model file from `file://`.

## How it is made

Nothing is a downloaded model or a photograph. The browser builds the whole mill when the page opens:

- **`data/mill.json`** is the building: the size of every room and where it is, the partitions and their doors, the
  windows, the stair, the light well, the courtyard and the garden, the marks the working mill left (`past`), and every
  item with its size, place and the way it faces. Positions are in metres from the south-west inside corner of the ground floor, x east, y north, z up.
- **`src/main.js`** turns it into geometry: walls with their window and door openings cut out, floor slabs with the
  stairwell cut through, ceiling beams, the slate roof, glazing bars and sills. It merges everything into one mesh
  per material and per floor, so the whole mill draws in about 900 calls with its shadows, and lifting a floor off is one switch.
- **`src/items.js`** makes each item from its shape (`mesh`): a desk is a top, a pedestal of drawers and a modesty
  panel; a swivel chair a seat, a back and a five-star base; a monitor a cased tube with its glass facing the way the
  item faces; a bookshelf bays of books in random colours (the same on every load). Each shape follows the reference
  sheets named in the item's `refs`.
- **`src/textures.js`** draws the brick (stretcher bond, 75 mm courses), the floorboards, the Welsh slate, the
  cobbles, the granite setts, the York stone flags and the striped lawn on canvases in code.

The light is a sun that casts shadows, a sky light and three.js's room environment for reflections, with AgX tone
mapping. Room sizes and positions follow the studio's own floor plan; where the plan marks a size as a judgement,
this model uses its numbers as they are.

| Path | What it is |
| --- | --- |
| `index.html` | the page and its controls |
| `src/` | the code that builds and shows the mill |
| `data/mill.json` | the building, as data |
| `vendor/three/` | three.js 0.187.0 and the add-ons it uses (orbit and pointer-lock controls, geometry merging, the room environment) |
| `docs/images/` | the pictures in this README and in [the listing](docs/listing.md) |

## Licence and credits

Made by Daniel Vaughan. Dalex Software is a fictional 1987 software studio.

- **Code** (`index.html`, `src/`): [MIT](LICENSE).
- **The model, the pictures and the text** (`data/mill.json`, `docs/`, this README): [CC BY-NC 4.0](LICENSE-ASSETS.md).
- **three.js** (`vendor/three/`): MIT, copyright the three.js authors ([licence](vendor/three/LICENSE)).
- **Not covered by either licence**: the Dalex Software name and logo, and its characters. All rights reserved.
