# Hybrid pronunciation production

Generate TTS during content production and ingest verified native recordings as they become available. Both paths end in the same lexeme-linked, versioned pronunciation record. Review the intended reading, sense, accent/locale, pace and recording quality. Keep source type, speaker or voice/provider identifier, permission record, duration, locale and review status.

| Stage | Required output |
|---|---|
| Prepare | Lexeme ID, disambiguating sense, target locale and reviewed reading. |
| Produce | Proposed 48 kHz mono WAV master, trimmed and checked for clipping. Track provider rights or speaker permission. |
| Review | Linguistic reviewer records draft, verified or rejected and a reason. Rejected recordings cannot be selected for release. |
| Encode | Opus web delivery plus tested compatible fallback. Verify decoded duration and audible start/end. Pin each file to the content release. |
| Play | Choose verified native in the requested locale when available, otherwise verified TTS. Prefetch nearby entries, cache on demand, allow repeat, volume and adjustable speed. |

Inspecting a second object cancels stale playback. Gesture restrictions or a failed fetch leave the word visible and present replay/retry. A release candidate needs a playable verified pronunciation for each of the 20 concepts. The hybrid policy allows reviewed TTS coverage while native recordings are in production. See [acceptance](acceptance.md).
