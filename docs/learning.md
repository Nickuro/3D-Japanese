# Multilingual vocabulary and learning

Resolve an inspectable entity's concept to a sense in the active target-language pack, then to the lexeme, reading, localized gloss and pronunciation. A concept describes a meaning. A lexeme is a written/spoken word in a language. A sense links the two. This supports several names for a thing and different senses of the same spelling. The scene stores only concept references. UI locale and learning language are independent.

For the rice bowl, the physical asset must look like a 茶碗. Map its concept to 茶碗 with reading ちゃわん and a context-specific English gloss. Reuse that association across instances. Keep コップ and マグカップ as separate concepts with distinct visuals. The lexicon can carry synonyms, examples, register, alternative spellings, Japanese kana, optional reviewed pitch accent and related forms. Validate metadata with each pack. Use English initially for UI/glosses as a proposed default.

Inspection resolves the active pack on demand. Save first discovery once per learner, target language and lexeme; retain the sense for display. Subsequent inspections and audio plays may be events, but never grade a review. If a required entry is absent, show an unavailable state and record a content diagnostic. Publishing blocks incomplete supported-language mappings. A second fixture language should exercise selection without adding a launch pack.

## Practice

Hunt draws only from reachable instances of discovered concepts. Beginners may use translation and reading, then advance to script or listening. Accept any reachable equivalent instance. With too few valid targets, invite exploration. Recall starts from an object and tests a choice or typed response from reviewed alternatives. Reject ambiguous distractor sets. Record attempts and hints. Provide an equivalent written activity if audio is unavailable.

The apartment adds FSRS through an adapter. Keep independent cards per learner, lexeme and skill: written recognition, listening recognition, meaning recognition, word production and reading recognition. A review event carries stable ID, time, result, hints, attempts, response time and rating 1–4. Proposed grading starts missed answers at Again and uses assisted/unassisted outcomes for the other grades; calibrate this before production. Replay events with the recorded scheduler version. Discovery count and due cards answer different questions. See [data contracts](contracts.md) and [audio production](audio.md).

The LRN-001 authoring fixture maps the shared mug concept to Japanese マグカップ (まぐかっぷ) and English mug. Each fixture pack includes an English interface gloss. The editor validates reference closure and requires exactly one preferred sense per covered concept in each target language. [Editor validation results](../evidence/editor-drafts/languages.json)
