# Persistence, access control and publishing

## Guest and cloud progress

The prototype starts locally. Use Dexie/IndexedDB for profile, settings, discoveries and later review events/cards. Keep audio/asset caches, optional saved physical poses, editor drafts and learner progress in distinct stores. Record schema/content versions. On failed storage writes, report unsaved progress and keep retryable session state. A room reset affects physical state only.

The apartment adds sign-in and optional sync. Use stable event IDs and an outbox. In one local transaction, append event, update derived state and enqueue sync. Acknowledge only after server commit. On reconnect, retry safely, union discoveries and deduplicate events. Recompute cards from ordered history with a deterministic tie-breaker and pinned scheduler version. Test concurrent device reviews and replay after interruption. Persist graphics and bindings locally. Cloud-eligible data includes learning history, mastery and language preferences. Specify guest-to-account merge before enabling it.

Keep published worlds, language packs, source rights, versioned assets, drafts, accounts, discoveries, review events and derived cards as distinct records. Store public payloads in versioned object storage and metadata/permissions in PostgreSQL when backend work begins. Migrate a copy transactionally and preserve the previous save on failure. Pin or map old concept/lexeme IDs across content revisions.

## Authorization

Anonymous players can read approved releases. Authenticated learners read/write their own learning records. Authors edit authorized drafts. Reviewers approve content and publishers advance release pointers. Enforce permissions server-side with row-level and storage policies. Test anonymous access, cross-user denial, private draft access, rejected uploads and restricted publication. Keep service keys server-side. Validate data types, sizes, media formats and reference closure at each import. Treat world documents as data.

## Release transaction

Save draft → validate → internal playable preview → visual and linguistic approval → immutable version → live release pointer. Validate manifests, geometry, licences, pack coverage, pronunciation, spawn clearance and budget evidence. Upload dependencies first, verify checksums, publish version metadata and update the pointer atomically. A failed upload leaves the previous release live. Roll back by repointing to a previously approved compatible release. Keep older pinned files available to existing saves/caches. Test offline play with previously cached content and a clear message for missing uncached files.
