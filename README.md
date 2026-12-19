# gezam

Use gezam when you want case norm on UUIDs and IDs to fail loudly in CI instead of quietly in production.

Case norm checks for UUIDs and IDs (typescript, single file, no dependencies)


## Documentation

- [Usage guide](./USAGE.md): commands, flags and exit codes
- [Design notes](./DESIGN.md): scope and the decisions behind the output format
- [FAQ](./FAQ.md): common questions about case norm
- [Changelog](./CHANGELOG.md): what changed in each release
- [Examples](./EXAMPLES.md): sample inputs and the reports they produce
- [Releases](https://github.com/tahuq/gezam/releases) and [wiki](https://github.com/tahuq/gezam/wiki)

## Setup

```sh
npm install github:tahuq/gezam
```

Zero dependencies; requires Node 20 or newer. The tool is one file, `src/index.ts`. From a checkout, run it directly:

```sh
node --experimental-strip-types src/index.ts ids.txt
```

Recent Node releases strip the types without the flag.

## Input format

One identifier per line, either a UUID or a ULID. Blank lines and lines starting with `#` are skipped, and the rest are numbered from 1. A UUID may be written with or without hyphens, with or without surrounding braces, and in either case. A ULID is exactly 26 letters and digits. Here is an `ids.txt`:

```
550e8400-e29b-41d4-a716-446655440000
{550E8400-E29B-41D4-A716-446655440000}
550e8400e29b41d4a716446655440000
00000000-0000-0000-0000-000000000000
01ARZ3NDEKTSV4RRFFQ69G5FAV
01arz3ndektsv4rrffq69g5fav
0183a6b2-7c3e-7000-8000-000000000000
00112233-4455-6677-8899-aabbccddeeff
33221100-5544-4766-8899-aabbccddeeff
hello
```

## Quick start

```sh
npx gezam ids.txt
```

```
[OK] gezam identifier=1 UUID version 4 is random
[FIXABLE] gezam identifier=2 UUID version 4 is random; stored with braces, canonical form is 550e8400-e29b-41d4-a716-446655440000
[FIXABLE] gezam identifier=3 UUID version 4 is random; stored with no hyphens, canonical form is 550e8400-e29b-41d4-a716-446655440000
[WARN] gezam identifier=4 the nil UUID (all zeros) often slips through validation
[OK] gezam identifier=5 ULID sorts lexically by time: 2016-07-30T23:54:10.259Z
[FIXABLE] gezam identifier=6 ULID in lowercase; canonical form is upper case (time 2016-07-30T23:54:10.259Z)
[OK] gezam identifier=7 UUID version 7 is time-ordered: 2022-10-05T05:50:58.622Z
[OK] gezam identifier=8 UUID version 6
[OK] gezam identifier=9 UUID version 4 is random
[WARN] gezam identifier=10 not a UUID or ULID
```

Returns 0 if nothing was found, 1 if any check failed, 2 if the input could not be read. This run returns 1. Every identifier gets exactly one line.

## Checks

| Level | Identifier | What gezam says |
|---|---|---|
| `OK` | canonical lower-case UUID, version 1 to 8 | the version, with the embedded time for version 7 |
| `FIXABLE` | UUID in braces, without hyphens, or in upper case | the canonical form |
| `WARN` | the nil UUID (all zeros) | often slips through validation |
| `WARN` | UUID with an invalid version or variant | when swapping the byte order of the first three fields gives a valid UUID, the swapped form is shown, because byte order of UUIDs differs in some Microsoft formats |
| `OK` | upper-case ULID | the time encoded in its first ten characters |
| `FIXABLE` | lower-case ULID | the upper-case canonical form |
| `WARN` | 26 characters that use `I`, `L`, `O` or `U` | not in the Crockford base32 alphabet |
| `WARN` | a ULID whose first character is above `7` | the timestamp would overflow 48 bits |
| `WARN` | anything else | not a UUID or ULID |

UUID version 7 is time-ordered and version 4 is random, so the first only carries a timestamp. For version 7 the date shown comes from the first 48 bits of the value. ULIDs use Crockford base32 and sort lexically by time. Uppercase and lowercase hex forms denote the same UUID, which is why the canonical form is always lower case: it makes string comparison and deduplication reliable.

### A Microsoft-style GUID

```sh
echo '00840e55-9be2-d441-a716-446655440000' | npx gezam -
```

```
[WARN] gezam identifier=1 byte order of UUIDs differs in some Microsoft formats: swapped it reads as 550e8400-e29b-41d4-a716-446655440000
```

The first three fields were written little-endian, as some GUID APIs do. The finding is a `WARN` rather than a `FIXABLE`, because gezam cannot know that the swapped value is the one you meant.

### Invalid ULIDs

```sh
printf '01ARZ3NDEKTSV4RRFFQ69G5FAL\n81ARZ3NDEKTSV4RRFFQ69G5FAV\n' | npx gezam -
```

```
[WARN] gezam identifier=1 ULIDs use Crockford base32; I, L, O and U are not in the alphabet
[WARN] gezam identifier=2 ULID timestamp overflows 48 bits
```

The Crockford alphabet leaves out four letters so that identifiers are hard to misread when typed. A ULID has a 48-bit timestamp in its first ten characters, and ten base32 digits can hold 50 bits, which is why anything starting above `7` cannot be valid.

## Command-line options

| Option | Effect |
|---|---|
| `--json` | emit a JSON array of findings |
| `--stop` | halt after the first failing check |
| `--no-output` | only the exit status matters |
| `--apply` | write fixes to a new file |

A lone `-` reads the identifiers from standard input.

### Applying fixes

```sh
npx gezam --apply --no-output ids.txt
head -4 ids.txt.fixed
```

```
550e8400-e29b-41d4-a716-446655440000
550e8400-e29b-41d4-a716-446655440000
550e8400-e29b-41d4-a716-446655440000
00000000-0000-0000-0000-000000000000
```

`--apply` writes `ids.txt.fixed` with one canonical line per identifier: UUIDs hyphenated and lower case, ULIDs upper case. Lines that gezam could not repair are copied as they were, apart from trimming surrounding spaces. Comments and blank lines are not copied. The original file is never touched. With standard input the fixed text goes to stdout.

### Stopping and JSON

`--stop` halts after the first identifier that is not `OK`. With `--json` the findings become one array:

```sh
npx gezam --json --stop ids.txt
```

```
[
  {
    "identifier": 1,
    "level": "OK",
    "message": "UUID version 4 is random"
  },
  {
    "identifier": 2,
    "level": "FIXABLE",
    "message": "UUID version 4 is random; stored with braces, canonical form is 550e8400-e29b-41d4-a716-446655440000"
  }
]
```

## From code

```ts
import { run, check } from "./index";

process.exitCode = run(["--apply", "sample.uuid"]);

const f = check("{550E8400-E29B-41D4-A716-446655440000}", 1);
console.log(f.level, f.fixed);
```

`check(text, n)` returns `{ n, level, message, fixed }` for one identifier. `run(argv)` takes the options without the node and script names and returns the exit code; it does not call `process.exit`.

## The problem

Edge cases drive this project. Example one: byte order of UUIDs differs in some Microsoft formats. Example two: UUID version 7 is time-ordered, version 4 is random.

## Common questions

**Large inputs?**
The file is read in one go and checked line by line, so memory grows with the file size.

**Same input, same output?**
Yes, byte for byte. There is no clock or random input.

**CI friendly?**
Yes; exit status plus optional JSON.

## Troubleshooting

**`usage: gezam FILE`.** No input was named. Give a path or `-`.

**`cannot read`.** The path is missing or is a directory.

**A hex string of 26 characters is read as a ULID.** Any 26 letters and digits are tried as a ULID first, so a value of that length that is meant to be something else is reported as one.

## Reporting issues

Pull requests should add a test that fails before the fix.

## Reference

Byte order of UUIDs differs in some Microsoft formats. UUID version 7 is time-ordered, version 4 is random. ULIDs use Crockford base32 and sort lexically by time. Some systems store UUIDs with braces or without hyphens. Uppercase and lowercase hex forms denote the same UUID. The nil UUID (all zeros) often slips through validation.

## How it is tested

The file exports `selfTest()`:

```sh
node --experimental-strip-types src/index.ts --self-test
```

It prints `self-test ok` and exits 0 on success.

## Principles

Unclear input is flagged rather than interpreted. Stable ordering of results. Fails closed; options open it up.

## Releases

- 0.1.0 published as a GitHub release.
