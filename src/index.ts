// gezam: case norm
import { readFileSync, writeFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const VERSION = "0.3.6";

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export interface Finding { n: number; level: "OK" | "WARN" | "FIXABLE"; message: string; fixed: string }

const hyphenate = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
/** Swap the byte order of the first three UUID fields (Microsoft GUID layout). */
export const swapGuid = (h: string) => {
  const rev = (s: string) => s.match(/../g)!.reverse().join("");
  return rev(h.slice(0, 8)) + rev(h.slice(8, 12)) + rev(h.slice(12, 16)) + h.slice(16);
};

export function check(raw: string, n: number): Finding {
  const s = raw.trim();
  const mk = (level: Finding["level"], message: string, fixed = s): Finding => ({ n, level, message, fixed });
  if (/^[0-9A-Za-z]{26}$/.test(s)) {
    const up = s.toUpperCase();
    if ([...up].some((c) => !CROCKFORD.includes(c))) return mk("WARN", "ULIDs use Crockford base32; I, L, O and U are not in the alphabet");
    if (up[0] > "7") return mk("WARN", "ULID timestamp overflows 48 bits");
    const ms = [...up.slice(0, 10)].reduce((a, c) => a * 32 + CROCKFORD.indexOf(c), 0);
    return up !== s ? mk("FIXABLE", `ULID in lowercase; canonical form is upper case (time ${new Date(ms).toISOString()})`, up)
      : mk("OK", `ULID sorts lexically by time: ${new Date(ms).toISOString()}`);
  }
  const m = /^\{?([0-9a-fA-F]{8})-?([0-9a-fA-F]{4})-?([0-9a-fA-F]{4})-?([0-9a-fA-F]{4})-?([0-9a-fA-F]{12})\}?$/.exec(s);
  if (!m) return mk("WARN", "not a UUID or ULID");
  const hex = m.slice(1).join("").toLowerCase();
  const canon = hyphenate(hex);
  if (/^0+$/.test(hex)) return mk("WARN", "the nil UUID (all zeros) often slips through validation", canon);
  const ver = parseInt(hex[12], 16), variant = parseInt(hex[16], 16);
  if (ver < 1 || ver > 8 || (variant & 0xc) !== 8) {
    const sw = swapGuid(hex);
    if (parseInt(sw[12], 16) >= 1 && parseInt(sw[12], 16) <= 8 && (parseInt(sw[16], 16) & 0xc) === 8) return mk("WARN", `byte order of UUIDs differs in some Microsoft formats: swapped it reads as ${hyphenate(sw)}`, canon);
    return mk("WARN", "version or variant bits are not those of an RFC 9562 UUID", canon);
  }
  const kind = ver === 7 ? `UUID version 7 is time-ordered: ${new Date(parseInt(hex.slice(0, 12), 16)).toISOString()}` : ver === 4 ? "UUID version 4 is random" : `UUID version ${ver}`;
  if (canon !== s) {
    const why = /^\{/.test(s) ? "braces" : !s.includes("-") ? "no hyphens" : "upper-case hex";
    return mk("FIXABLE", `${kind}; stored with ${why}, canonical form is ${canon}`, canon);
  }
  return mk("OK", kind);
}

export function run(argv: string[]): number {
  let json = false, stdin = false, apply = false, stop = false, quiet = false, file = "";
  for (const a of argv) {
    if (a === "--json") json = true;
    else if (a === "--apply") apply = true;
    else if (a === "--stop") stop = true;
    else if (a === "--no-output") quiet = true;
    else if (a === "-") stdin = true;
    else if (a.startsWith("--")) { console.error(`gezam: unknown option ${a}`); return 2; }
    else file = a;
  }
  if (!stdin && !file) { console.error("usage: gezam FILE"); return 2; }
  let text: string;
  try { text = readFileSync(stdin ? 0 : file, "utf8"); }
  catch { console.error(`gezam: cannot read ${stdin ? "stdin" : file}`); return 2; }
  const rows = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#"));
  const found: Finding[] = [];
  for (const [i, row] of rows.entries()) {
    found.push(check(row, i + 1));
    if (stop && found[found.length - 1].level !== "OK") break;
  }
  if (!quiet) {
    if (json) console.log(JSON.stringify(found.map(({ n, level, message }) => ({ identifier: n, level, message })), null, 2));
    else for (const f of found) console.log(`[${f.level}] gezam identifier=${f.n} ${f.message}`);
  }
  if (apply) {
    const out = found.map((f) => f.fixed).join("\n") + "\n";
    if (stdin) process.stdout.write(out);
    else writeFileSync(`${file}.fixed`, out);
  }
  return found.some((f) => f.level !== "OK") ? 1 : 0;
}

export function selfTest(): void {
  const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`${a} !== ${b}`); };
  eq(check("550e8400-e29b-41d4-a716-446655440000", 1).level, "OK");
  eq(check("{550E8400-E29B-41D4-A716-446655440000}", 1).fixed, "550e8400-e29b-41d4-a716-446655440000");
  eq(check("550e8400e29b41d4a716446655440000", 1).message.includes("no hyphens"), true);
  eq(check("00000000-0000-0000-0000-000000000000", 1).level, "WARN");
  eq(check("01ARZ3NDEKTSV4RRFFQ69G5FAV", 1).level, "OK");
  eq(check("01arz3ndektsv4rrffq69g5fav", 1).fixed, "01ARZ3NDEKTSV4RRFFQ69G5FAV");
  eq(check("0183a6b2-7c3e-7000-8000-000000000000", 1).message.includes("time-ordered"), true);
  eq(check("xyz", 1).level, "WARN");
  eq(swapGuid("00112233445566778899aabbccddeeff"), "33221100554477668899aabbccddeeff");
  eq(run([]), 2);
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  if (args.includes("--self-test")) { selfTest(); console.log("self-test ok"); process.exit(0); }
  process.exitCode = run(args);
}
