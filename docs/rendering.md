# Anime rendering

Aim for a warm Japanese interior with clean silhouettes, matte cel bands, restrained texture detail, soft baked ambient light and selective outlines. A glass and a mug must be distinguishable before either word appears. Use a consistent material swatch scene under the kitchen lighting to review the six shared profiles: wood, ceramic, metal, glass, fabric and plastic.

Start with Babylon WebGL 2. Treat WebGPU as an optional later path. Map exported material IDs to shared toon/Node Material profiles on load. Keep the light direction and shadow-band transitions coherent across imported and handmade models. Test glass against the countertop and cookware at both high and low quality. Limit dynamic shadow casters and outline the current target without obscuring its silhouette.

Batch static architectural surfaces, instance repeats, share mesh data for independently moving props and preserve entity-level picking. Compress textures with KTX2 and evaluate Meshopt for geometry. Low quality can reduce render scale, shadow resolution and outlines. Preserve legibility of target cues and Japanese text. Compare reference views of the empty room, occupied counter and open cupboard. Log frame timing alongside images. See [asset review](assets.md) and [budget measurements](quality.md).
