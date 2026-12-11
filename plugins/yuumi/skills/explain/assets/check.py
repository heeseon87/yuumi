#!/usr/bin/env python3
"""Check an explain answer for terminal width and alignment.

Usage: python3 check.py [--width N] [file]   (reads stdin when no file)

Only fenced code blocks are treated as diagrams. Each diagram line is split
into the drawing and its margin note: the note starts at the first run of two
or more spaces that is followed by a wide (Hangul/CJK) character.

Fails (exit 1) when
  - a line is wider than --width terminal columns,
  - a wide character sits inside the drawing,
  - margin notes in one block start at different columns,
  - box lines (drawing starts and ends with '|' or '+') next to each other
    differ in width.
Warns on East Asian ambiguous characters in the drawing (e.g. '·', '→', '─'),
which some terminals draw two columns wide.
"""
import json
import re
import sys
import unicodedata


def col(ch):
    return 2 if unicodedata.east_asian_width(ch) in ("W", "F") else 1


def width(s):
    return sum(col(c) for c in s)


def is_wide(ch):
    return unicodedata.east_asian_width(ch) in ("W", "F")


def split_note(line):
    """Return (drawing, note, broken). The note starts after the last run of two
    or more spaces before the first wide character. broken: no such gap, or box
    characters follow it, so the wide character sits in the drawing."""
    i = next((k for k, c in enumerate(line) if is_wide(c)), None)
    if i is None:
        return line.rstrip(), "", False
    gap_at = line.rfind("  ", 0, i)
    if gap_at < 0:
        drawing = line[:i].rstrip()
        return drawing, line[i:], bool(drawing.strip())
    start = gap_at + 2
    while start < len(line) and line[start] == " ":
        start += 1
    drawing, note = line[:start].rstrip(), line[start:]
    broken = bool(re.search(r"\||\+-|-\+", note))
    return drawing, note, broken


def blocks(text):
    out, cur, inside, prose = [], None, False, []
    for ln in text.splitlines():
        if ln.lstrip().startswith("```"):
            if inside:
                out.append(cur)
            else:
                cur = []
            inside = not inside
            continue
        (cur if inside else prose).append(ln)
    return out, prose


def hangul(s):
    return sum(1 for c in s if "가" <= c <= "힯")


def check(text, limit):
    diagrams, prose = blocks(text)
    errors, warnings = [], []
    m = {"diagrams": len(diagrams), "drawing_lines": 0, "note_hangul": 0,
         "prose_hangul": hangul("\n".join(prose)), "max_width": 0}
    for bi, block in enumerate(diagrams, 1):
        note_cols, run = set(), []
        for li, line in enumerate(block, 1):
            where = f"block {bi} line {li}"
            w = width(line)
            m["max_width"] = max(m["max_width"], w)
            if w > limit:
                errors.append(f"{where}: {w} columns > {limit}")
            drawing, note, broken = split_note(line)
            if drawing.strip():
                m["drawing_lines"] += 1
            if broken:
                errors.append(f"{where}: wide character inside the drawing")
                note = ""
            m["note_hangul"] += hangul(note)
            amb = sorted({c for c in drawing if unicodedata.east_asian_width(c) == "A"})
            if amb:
                warnings.append(f"{where}: ambiguous-width {''.join(amb)}")
            if note:
                note_cols.add(width(line[: len(line) - len(note)]))
            body = drawing.strip()
            if len(body) > 1 and body[0] in "|+" and body[-1] in "|+":
                run.append((li, width(drawing)))
            else:
                if len({x for _, x in run}) > 1:
                    errors.append(f"block {bi} lines {run[0][0]}-{run[-1][0]}: box edges at {sorted({x for _, x in run})}")
                run = []
        if len({x for _, x in run}) > 1:
            errors.append(f"block {bi} lines {run[0][0]}-{run[-1][0]}: box edges at {sorted({x for _, x in run})}")
        if len(note_cols) > 1:
            errors.append(f"block {bi}: margin notes start at columns {sorted(note_cols)}")
    total = m["note_hangul"] + m["prose_hangul"]
    m["hangul_per_drawing_line"] = round(total / m["drawing_lines"], 1) if m["drawing_lines"] else None
    return {"ok": not errors, "errors": errors, "warnings": warnings, "metrics": m}


def main(argv):
    limit, path = 100, None
    args = iter(argv)
    for a in args:
        if a == "--width":
            limit = int(next(args))
        else:
            path = a
    text = open(path, encoding="utf-8").read() if path else sys.stdin.read()
    result = check(text, limit)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
