# The backup file

A backup is one UTF-8 JSON file, for example `jarvis-backup-2027-01-31.json`. Any text editor or programming language can read it. **It is private and not encrypted.**

```json
{
  "format": "jarvis-backup",
  "formatVersion": 1,
  "schemaVersion": 1,
  "createdAt": "2027-01-31T20:15:00+05:30",
  "counts": { "txn": 214 },
  "checksum": "64 hexadecimal digits",
  "records": [],
  "versions": []
}
```

| Field | Meaning |
|---|---|
| `formatVersion` | Version of this file format. Jarvis refuses a newer one |
| `schemaVersion` | Version of the records. Older ones are upgraded when restored |
| `only` | Not always there. The areas in the file, when it holds only a part. Such a file can be added to what is there, never put in its place |
| `counts` | Number of records of each type, the bin included |
| `checksum` | SHA-256 of the canonical JSON of `{records, versions}`: keys sorted, no spaces, undefined left out, records sorted by `id`, versions by `opId`, every `syncedAt` null |

## Records

Every record has the same outside:

| Field | Meaning |
|---|---|
| `id`, `type` | For example `txn_…`, `txn`. All 67 types and their fields are in [`schema.json`](../schema.json) |
| `v` | Version of the record format |
| `day` | Local day it belongs to, `YYYY-MM-DD`, or null |
| `createdAt`, `editedAt` | Milliseconds since 1970, UTC |
| `editedBy`, `opId` | Random codes of the device and of the last change |
| `deletedAt` | null, or when it went to the bin |
| `syncedAt` | Always null in a backup |
| `data` | The fields of its type |

Money is in whole paise (₹150 is `15000`), weight in grams, length in millimetres, time in minutes unless the name says otherwise. A missing field means "not known", never 0. Pictures and PDFs are base64 in records of the type `image`.

## Versions

Earlier copies of changed records: `opId` (the change that replaced it), `recId`, `type`, `editedAt`, `editedBy`, `reason` (edit, conflict, delete, restore, import, undo) and `before`, the whole earlier record or null.

## Restoring

The file is checked first: complete, right checksum, known types, every record valid. It is written beside the present records, read back and compared, and only then taken into use. The replaced records are kept for 7 days.
