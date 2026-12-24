# gezam

gezam handles ext split for file paths with no configuration and no third-party packages.

gezam - ext split for file paths, in Python

## More docs

- [Usage](./USAGE.md)
- [Design](./DESIGN.md)

## Running it

```sh
python -m gezam sample.path
```

From code:

```python
from main import run

code = run(["--format ndjson", "sample.path"])
raise SystemExit(code)
```

Exit codes: 0 clean, 1 findings, 2 unreadable input.

## Motivation

The short version: Windows accepts both slashes but some APIs only one. Also, symlinks can make two different paths point to one file.

## Getting it

```sh
pip install git+https://github.com/tahuq/gezam
```

Single file, standard library only. Works on Python 3.10 or newer.

## What it catches

- Path length limits differ between systems and APIs.
- Case-insensitive file systems make Readme.md and README.md collide.
- Unicode file names may be stored in NFC or NFD depending on the OS.
- Reserved names like CON and NUL cannot be files on Windows.

## Flags

| Option | Effect |
|---|---|
| `--format ndjson` | one JSON object per finding |
| `--write` | save a repaired copy as <input>.fixed |
| `-` | read from stdin |
| `--limit N` | inspect at most N paths |

## Known gaps

Malformed paths are flagged, not repaired.

## Questions

**Why one file?**
So it can be vendored into a repo and reviewed in a few minutes.

**Will it modify my file paths?**
No. `--write` creates a separate file and leaves the original alone.


## Helping out

Patches with a fixture are easy to merge.

## Notes on file paths

Windows accepts both slashes but some APIs only one. Symlinks can make two different paths point to one file. Path length limits differ between systems and APIs. Case-insensitive file systems make Readme.md and README.md collide. Unicode file names may be stored in NFC or NFD depending on the OS. Reserved names like CON and NUL cannot be files on Windows.

## Sample output

```
gezam [pass] path #1: Windows accepts both slashes but some APIs only one
gezam [repair] path #2: symlinks can make two different paths point to one file
gezam [repair] path #3: path length limits differ between systems and APIs
gezam [repair] path #4: case-insensitive file systems make Readme.md and README.md c
gezam [repair] path #5: Unicode file names may be stored in NFC or NFD depending on 
gezam [note] path #6: reserved names like CON and NUL cannot be files on Windows
gezam [pass] path #7: Windows accepts both slashes but some APIs only one
```

## Tests

Each rule has a fixture under tests/ and an expected report; the runner diffs them exactly. A fixed bug gets a new fixture.

## Choices made

Flags only, no config file. Ambiguity is reported, never guessed. Strict by default, with flags to loosen.

## History

- main: work in progress.
