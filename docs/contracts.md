# Core interfaces and schema boundaries

These v0.4 TypeScript-shaped specifications document a future wire format and runtime API. Validate all external records at ingress and infer implementation types from those validators. Schema version identifies format. Content version identifies a particular immutable revision.

## World data

```typescript
type EntityId = string;
type AssetId = string;
type WorldId = string;
type ConceptId = string;
type LexemeId = string;
type LanguageCode = string;

type Vector3Data = [
  x: number,
  y: number,
  z: number
];

type QuaternionData = [
  x: number,
  y: number,
  z: number,
  w: number
];

interface TransformData {
  position: Vector3Data;
  rotation: QuaternionData;
  scale: Vector3Data;
}

interface VersionedReference {
  id: string;
  version: number;
}
```

```typescript
interface WorldEntity {
  id: EntityId;
  name: string;

  asset: VersionedReference;
  transform: TransformData;

  parentId?: EntityId;

  components: ComponentConfig[];

  enabled: boolean;
  tags: string[];
}
```

```typescript
interface InspectableConfig {
  type: "inspectable";
  conceptId: ConceptId;
  interactionDistance?: number;
}

interface GrabbableConfig {
  type: "grabbable";
  allowRotation: boolean;
  allowThrowing: boolean;
  maxHoldDistance: number;
}

interface RigidBodyConfig {
  type: "rigidBody";
  motionType: "static" | "dynamic" | "kinematic";
  mass: number;
  friction: number;
  restitution: number;
}

interface HingedConfig {
  type: "hinged";
  node: string;
  pivot: Vector3Data;
  axis: Vector3Data;
  minAngle: number;
  maxAngle: number;
}

interface SlidingConfig {
  type: "sliding";
  node: string;
  axis: Vector3Data;
  minDistance: number;
  maxDistance: number;
}

interface ContainerConfig {
  type: "container";
  volumeNode: string;
}

interface ResettableConfig {
  type: "resettable";
  resetWhenLost: boolean;
}

type ComponentConfig =
  | InspectableConfig
  | GrabbableConfig
  | RigidBodyConfig
  | HingedConfig
  | SlidingConfig
  | ContainerConfig
  | ResettableConfig;
```

```typescript
interface WorldManifest {
  schemaVersion: number;

  id: WorldId;
  version: number;

  name: string;
  description: string;

  spawn: TransformData;

  environment: {
    lightingProfile: string;
    gravity: Vector3Data;
    ambientAudio?: string;
  };

  bounds: {
    minimum: Vector3Data;
    maximum: Vector3Data;
  };

  entities: WorldEntity[];

  supportedLanguages: LanguageCode[];

  dependencies: VersionedReference[];
}
```

Use right-handed metres, Y up, normalized XYZW rotations and editor-facing degrees. Declare angle units at the editor/physics adapter. Reject nonfinite transforms, duplicate IDs, parent cycles, unresolved dependencies, inverted limits, invalid axes, missing part nodes, unknown component kinds and spawns inside solids. Parent-local transforms compose once. Asset references pin a version. Authoring structure needs the build representation described in the [editor specification](editor.md).

## Runtime ports

```typescript
interface GameRuntime {
  initialize(canvas: HTMLCanvasElement): Promise<void>;

  loadWorld(manifest: WorldManifest): Promise<void>;

  start(): void;
  pause(): void;
  resume(): void;

  resetWorld(): Promise<void>;
  unloadWorld(): Promise<void>;

  dispose(): void;
}
```

```typescript
interface GrabSession {
  entityId: EntityId;
  localGrabPoint: Vector3Data;
  holdDistance: number;
  targetRotation: QuaternionData;
  startedAt: number;
}

interface GrabSystem {
  tryGrab(entityId: EntityId): boolean;
  release(): void;
  throwHeldObject(): void;

  setHoldDistance(distance: number): void;
  rotateHeldObject(delta: Vector3Data): void;

  getSession(): GrabSession | null;

  updatePhysics(deltaTime: number): void;
}
```

```typescript
interface InteractionAction {
  id: string;
  labelKey: string;
  priority: number;
  enabled: boolean;
}

interface InteractionContext {
  playerId: string;
  targetEntityId: EntityId;
  distance: number;
  hitPoint: Vector3Data;
}

interface InteractionHandler {
  canExecute(context: InteractionContext): boolean;

  execute(context: InteractionContext): void;
}
```

Resolve action availability again on execution if the target has moved. Keep world reset and learner reset separate. Return actionable errors carrying document path, entity and offending field to editor/importer callers.

## Language and learning records

```typescript
interface Concept {
  id: ConceptId;
  semanticKey: string;
  category: string;
  description: string;
}

interface Lexeme {
  id: LexemeId;
  language: LanguageCode;

  writtenForm: string;
  reading?: string;

  partOfSpeech: string;

  metadata: Record<string, unknown>;
}

interface LexemeSense {
  id: string;
  lexemeId: LexemeId;
  conceptId: ConceptId;

  usageNotes?: string;
  preferred: boolean;
}

interface LocalisedGloss {
  senseId: string;
  language: LanguageCode;
  text: string;
}
```

```typescript
interface LanguagePack {
  id: string;
  version: number;

  targetLanguage: LanguageCode;
  supportedInterfaceLanguages: LanguageCode[];

  lexemes: Lexeme[];
  senses: LexemeSense[];
  glosses: LocalisedGloss[];
  pronunciations: Pronunciation[];
}
```

```typescript
interface Pronunciation {
  id: string;
  lexemeId: LexemeId;

  locale: string;
  audioUrl: string;

  source: "tts" | "native";

  voiceId?: string;
  provider?: string;

  durationMs: number;

  status:
    | "draft"
    | "verified"
    | "rejected";

  version: number;
}
```

```typescript
type LearningSkill =
  | "written-recognition"
  | "listening-recognition"
  | "meaning-recognition"
  | "word-production"
  | "reading-recognition";

interface ReviewCard {
  id: string;
  userId: string;
  lexemeId: LexemeId;
  skill: LearningSkill;

  dueAt: string;
  schedulerVersion: string;
  schedulerState: unknown;
}

interface ReviewEvent {
  id: string;
  cardId: string;

  occurredAt: string;
  correct: boolean;

  hintsUsed: number;
  attempts: number;
  responseTimeMs: number;

  rating: 1 | 2 | 3 | 4;
}
```

Validate language-specific metadata within the pack adapter. Every sense must resolve to a lexeme and concept, every gloss to a sense, and every pronunciation to a lexeme. Require one preferred sense mapping for each supported concept in each release context. Store times in UTC and version scheduler state. Only a validated adapter reads its opaque state. See [linguistic rules](learning.md) and [save semantics](platform.md).

## Authored rigid geometry and hinges

World and physics use two optional v1 components introduced by ADR-014. An entity with `assetPhysics` must have a rigid body and a pinned asset. Resolve its manifest collider nodes from that entity's loaded GLB instance before creating the body. The physics input is `AssetBodyGeometry` in body-local metres after instance scale. Each oriented box or Y-axis circular cylinder supplies a centre, full side lengths and optional normalized XYZW rotation. Multiple primitives form a compound, including hollow shelf or drawer assemblies. A circular cylinder requires equal X and Z diameters. Fail load on unresolved geometry.

A dynamic leaf with `{type:"assetHinge",node:"PART_door"}` references the pinned part record. Supply its resolved body-local pivot and unit axis, plus its signed manifest limits in degrees. Physics builds the matching frames in the moving and anchored body and converts degrees to radians. World-authored sliders continue to use their existing component. A static case and moving leaf occupy separate entities. The stable entity ID owns its body, picking, retrieval and reset. This path requires a fixed floor anchor.

Migrate an existing hinge by pinning the desired export, adding assetPhysics and replacing its legacy hinged component with assetHinge. Do not copy legacy pivot coordinates into the new part. Compare travel, floor clearance and contacts and revise doorway placement if needed. Worlds without the opt-in read their existing rigid shape, pivot, axis and stops. Older clients cannot read a world containing the new component kinds. Publish the corresponding runtime with that world revision and retain the old pinned world for rollback.

## Parametric construction and compiled surfaces

The session-local structural draft (schema 1) owns a world ID and revision, a rectangular footprint in X/Z metres, floor elevation, floor thickness and tile repeat distance. Its four ordered corner references run north-west, north-east, south-east and south-west. Each wall refers to adjacent corners and carries a material and its own ordered opening records. Shell height and wall thickness are shared. A ceiling has a stable ID, material and thickness. Opening offsets increase from each wall's start corner and sills are relative to the floor top.

The editor compiles each surviving solid into a static root-level box@1 entity. The additive structuralSurface component holds the authored owner ID, material (tile or plaster) and positive repeatMetres. Floor and ceiling keep their draft IDs. Wall fragments refer back to a stable wall ID and derive their keys from opening edges. Changes to topology can create or retire fragment IDs. Existing worlds need no migration. A world with structuralSurface requires the updated renderer and schema.

Undo and redo restore the original document and revision. A later accepted edit on a new branch receives a fresh revision in the same session. The game receives the compiled snapshot through an origin-, window- and token-checked message, validates it, and calls GameRuntime.loadWorld. The editor exposes NUXT_PUBLIC_GAME_URL for deployments with a separate game origin. The local default is port 3000 on the editor host.

## Portable editor draft version 1

The file envelope identifies the format, schema version and SHA-256 of its canonical draft (recursively sorted object keys, authored array order retained). The draft contains explicit structural parameters or null for an object-only study, a world manifest of authored entities, and a dependency inventory with exact versions, binary digests and named asset-part definitions. The built-in box@1 has no external binary. The compiler regenerates structural solids from the parameters. The loader verifies the inventory against the editor's approved catalog before it swaps the document. Unknown versions and mismatched content are rejected. The checksum detects accidental changes and does not establish authorship.

Entities may carry optional local box volumes with a VOLUME_ node name, local center and positive dimensions in metres. The editor resolves container.volumeNode within the same entity, assetHinge.node within its exact pinned asset, and inspectable.conceptId within the validated concept registry. Existing entities without local volumes retain their original representation. Volume authoring does not implement sensor membership. Undo history, selection and in-progress form text are session state.
