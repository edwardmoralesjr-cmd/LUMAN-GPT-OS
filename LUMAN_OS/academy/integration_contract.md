# Academy learning-summary contract

Status: implemented inside the private Academy; external receiver and transport are not implemented. Version 2, documented 2026-12-08.

## Existing private API

`GET /api/progress` returns `{record, catalog}`. A record contains `revision`, `syncedAt` and `courses`; a new account has `record: null`. Production access requires the platform's authenticated visitor identity and the Academy owner allowlist. This endpoint has no cross-origin API policy and is not a public service-to-service receiver.

`POST /api/progress` accepts exactly `writer`, `revision` and `courses`, with JSON content type and matching Origin. `writer` is a device UUIDv4; it is not an authentication credential. `revision` is an increasing positive safe integer. Maximum request size is 32 KiB. Successful acknowledgement contains the accepted revision and server sync time. Exact retries are idempotent; different writers, stale/conflicting revisions and altered same-revision payloads return 409. Preserve device exports when a conflict occurs.

Each built-in course row has the following fields:

| Field | Meaning and bound |
| --- | --- |
| `course` | `ci-foundations-v1`, `io-psychology-v1` or `ai-manufacturing-v1` |
| `completed` | Modules with score ≥ 80% and nonempty practical evidence; 0–12, 0–12 or 0–15 |
| `lastCompleted` | Known most-recent module ID, or null when unavailable; never invent completion order on a bulk import |
| `next` | Recommended incomplete module ID, or null when all are completed |
| `assessment` | Null, or `{kind, module, percent}`; kind is `diag` with null module, or `module` with a known module ID |
| `development.enrolled` | Boolean; records explicit enrollment or existing assessment/completion activity |
| `development.competencies` | Count of course competencies with self-reported level ≥ 3 and evidence |
| `development.projects` | Count of synthetic cases with notes, safety gate and five rubric scores totaling ≥ 16/20 |
| `development.gaps` | Unique known module IDs with measured diagnostic/module score below 80%; an empty list can mean unassessed |
| `development.milestones` | Recorded roadmap milestone count, 0–13 for Course 003 and 0 for the other courses |
| `development.history` | At most ten `{kind, module, percent, date}` entries, with integer 0–100 score and ISO timestamp |

Legacy two-course payloads without `development` remain accepted. Reads normalize the catalog to three rows; old-client writes preserve existing third-course/development values. There is no destructive database migration.

Only whitelisted fields are serialized. Detailed evidence, answers, free-text notes, names, savings amounts, study preferences, custom courses and imported extra history fields are excluded. The device retains at most 50 assessment history entries; the summary carries at most ten per course. Counts are learning indicators, not independently verified professional credentials.

## Manual LUMAN OS export

The Academy settings export contains:

```json
{
  "schema": "luman-academy-summary/2",
  "exportedAt": "2026-12-08T12:00:00.000Z",
  "source": "LUMAN Academy",
  "delivery": "Manual export; external synchronization not verified",
  "courses": []
}
```

This is a structural example, not a learner record. Actual exports include the three course rows. The packet does not include a transport writer, revision or authenticated identity. Its date is an export time, not proof of server acceptance. A separate full backup contains local evidence and must remain private.

## Requirements for a future external receiver

1. Identify an actual private receiving application and a user-authorized, scoped authentication method. Keep secrets server-side. Map the authenticated account without trusting a client-supplied identity.
2. Define a versioned transport envelope with source, subject, event ID and monotonic source revision. Validate the course schema, sizes and identifiers before writing.
3. Persist delivery outcome with the idempotency key. Reject conflicting revisions, retain provenance and implement reconciliation for acknowledgement loss. Do not silently merge competing devices.
4. Store only necessary fields in a private data store, with readable/correctable records and clear retention/export controls. Keep all learner records out of public Git history.
5. Provide authenticated readback. Display pending, failed, conflicted and acknowledged states accurately. Show last verified server time; never imply that a successful download means delivery.
6. Test duplicate delivery, stale revision, wrong user, missing permission, offline recovery, partial outage, schema mismatch and revocation. Preserve the existing Academy record and allow disabling the integration without deleting evidence.

Do not claim external synchronization until an authorized test event is received, read back under the correct account and visibly acknowledged. No endpoint URL, deployment, credentials or cross-site access is created by this contract.
