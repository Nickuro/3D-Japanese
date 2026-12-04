# Physics sandbox verification protocol

Record the browser build, GPU backend, viewport and world revision with each capture. Start each interaction sequence from the authored reset pose. The initial fixture drop is the FND-001 compatibility check. QA-001 uses the integrated sandbox.

| Sequence | Input or stimulus | Observable result to record |
|---|---|---|
| Startup and pause | Enter play, move the mouse, walk forward, open journal, leave tab, return and resume | Pointer lock and view follow the current mode. Movement stops on focus loss. A released key stays released. |
| Capsule | Walk against a wall, sprint across open floor, crouch under a shelf, jump | Position, standing clearance and eye height agree with collision geometry. |
| Drop and reach | Drop the mug from 1 m, wait for rest, aim across a solid wall | Final height and velocity, nearest visible hit and unavailable action through wall. |
| Carry | Pick mug off centre, change distance, press R and move mouse, push against wall, release | Grab ID, local contact, rotation, distance, near-side clearance and retained momentum. |
| Throw | Middle click with lightweight prop then with restricted item | Velocity change remains bounded. Restricted item receives no throw impulse. |
| Hinges | Operate cupboard and fridge from both sides, drag past each stop | Measured travel in degrees for both configurations, contact with carried objects and limits. |
| Drawer | Pull off axis, push closed, repeat | Signed rail travel at both stops, lateral displacement and rotation. |
| Storage | Put mug on cabinet shelf, release, close door, reopen | Mug remains within the physical compartment. |
| Recovery | Move a grabbed prop outside bounds, step, then reset the world after articulating storage | Safe pose, velocity, grab release, restored player and joint positions. |
| Repeated load | Ten load/unload cycles after startup | Compare live bodies, constraints, meshes, textures and listener counts against the initial unloaded state. |
| Performance | Use the same viewport and world for an exploration run and contact-heavy run | Record sampling duration, frame count, median FPS and p95 frame time; identify software rendering when present. |

Human observation and automated browser results have separate sign-off. The kitchen benchmark and its 41 gates require later content.
