# Physics and desktop input

Use a capsule controller, gravity of 9.81 m/s² and a 60 Hz fixed simulation as starting values. Proposed standing/crouched heights are 1.75/1.15 m with 0.30 m radius, 1.65 m standing eye height and 0.25 m maximum step. Walk at 2.5 m/s, crouch at 1.2 and sprint at 4.5. Start at 85° horizontal FOV, 2.5 m inspection reach and 2 m initial grab reach. Test a low shelf, closed door and narrow aisle before tuning.

| Input | Action |
|--------|--------|
| WASD | Movement |
| Mouse | Camera rotation |
| Left click | Grab / release |
| Right click | Inspect vocabulary |
| Middle click | Throw held object |
| Scroll wheel | Adjust holding distance |
| R + mouse | Rotate held object |
| E | Contextual interaction |
| Ctrl | Crouch |
| Space | Jump |
| Shift | Sprint |
| Tab | Vocabulary journal |
| Q | Repeat pronunciation |
| Esc | Pause |

## Interaction resolution

Raycast from camera to first visible eligible surface. Resolve child meshes to entity and part, check reach/occlusion and query enabled component actions. Grab on a constrained part begins a drag along the hinge or slider. Inspect is its own mapped action. Exploring can enter Holding, Manipulating, Inspecting or Paused. Inspecting a held item remembers Holding. Closing menus restores the prior valid state. On lost focus cancel pending drag/input, release pointer lock and require a gesture to resume.

A grab stores entity, local contact point, hold distance and desired rotation. Pull a dynamic body toward an obstruction-limited target with bounded spring force and damping. Account for mass, clamp torque/speed and release a stretched constraint. Rotate the held body independently. Drop retains velocity. Throw adds a bounded impulse to eligible objects. Exclude holder collision while retaining wall, furniture and prop contacts. Sleep settled bodies and wake on contact.

Use static room colliders, simplified dynamic prop shapes, articulated furniture parts and overlap-only sensors. Hinge and slider limits belong to reusable components. Use physical shelves and sides to contain items in P0. P1 sensors track logical membership. If a body leaves world bounds, restore its authored safe pose, clear velocity and release any active grab. Resetting the room also resets joints. Journal entries survive. Verify using [acceptance checks](acceptance.md).
