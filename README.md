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

Zero dependencies; requires Node 20 or newer.

## Quick start

```sh
npx gezam sample.uuid
```

From code:

```ts
import { run } from "./index";

process.exitCode = run(["--apply", "sample.uuid"]);
```

Returns 0 if nothing was found, 1 if any check failed, 2 if the input could not be read.

## Command-line options

| Option | Effect |
|---|---|
| `--json` | emit a JSON array of findings |
| `--stop` | halt after the first failing check |
| `--no-output` | only the exit status matters |
| `--apply` | write fixes to a new file |

## The problem

Edge cases drive this project. Example one: byte order of UUIDs differs in some Microsoft formats. Example two: UUID version 7 is time-ordered, version 4 is random.

## Checks

- ULIDs use Crockford base32 and sort lexically by time.
- Some systems store UUIDs with braces or without hyphens.
- Uppercase and lowercase hex forms denote the same UUID.

## Common questions

**Large inputs?**
It reads identifiers incrementally, so memory use stays low.

**Same input, same output?**
Yes, byte for byte.

**CI friendly?**
Yes; exit status plus optional JSON.


## Reporting issues

Pull requests should add a test that fails before the fix.

## Reference

Byte order of UUIDs differs in some Microsoft formats. UUID version 7 is time-ordered, version 4 is random. ULIDs use Crockford base32 and sort lexically by time. Some systems store UUIDs with braces or without hyphens. Uppercase and lowercase hex forms denote the same UUID. The nil UUID (all zeros) often slips through validation.

## Example run

```
[FIXABLE] gezam identifier=1 byte order of UUIDs differs in some Microsoft formats
[WARN] gezam identifier=2 UUID version 7 is time-ordered, version 4 is random
[OK] gezam identifier=3 ULIDs use Crockford base32 and sort lexically by time
[FIXABLE] gezam identifier=4 some systems store UUIDs with braces or without hyphens
[WARN] gezam identifier=5 uppercase and lowercase hex forms denote the same UUID
[WARN] gezam identifier=6 the nil UUID (all zeros) often slips through validation
[WARN] gezam identifier=7 byte order of UUIDs differs in some Microsoft formats
[WARN] gezam identifier=8 UUID version 7 is time-ordered, version 4 is random
```

## How it is tested

Tests run every check against small inputs and compare the result with a golden file. Regressions get a new golden file.

## Principles

Unclear input is flagged rather than interpreted. Stable ordering of results. Fails closed; options open it up.

## Releases

- 0.1.0 published as a GitHub release.
