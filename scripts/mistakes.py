"""Records the programs with one mistake each, and what every compiler and program says about them.

python3 -B scripts/mistakes.py BENCHMARKS    writes release/mistakes.json

BENCHMARKS is a checkout of the benchmark repository. Its run.py builds and runs the programs. DUORYN, RUSTC and ZIG
can name the tools.
"""
from concurrent.futures import ThreadPoolExecutor
import json
import platform
from pathlib import Path
import re
import sys

BENCH = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(BENCH))
import run

LANGUAGES = {"Duoryn": "duo", "C": "c", "C++": "cpp", "Rust": "rs", "Zig": "zig"}
# The line in which a compiler or a program names the mistake.
SAYS = re.compile(r"error|warning|panic|terminate|what\(\)|E\d{3}|R\d{3}|stack|overflow", re.I)


def said(text):
    """The first line that names the mistake, without colors, folders and numbers that change with each run."""
    text = re.sub(r"\x1b\[[0-9;]*m|[^\s:]*mistakes/| \(\d+\)(?= panicked| has)|(?<=thread) \d+(?= panic)| at address 0x[0-9a-f]+", "", text)
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    found = next((i for i, line in enumerate(lines) if SAYS.search(line)), 0)
    line = " ".join(lines[found:found + (2 if lines and lines[found].endswith(":") else 1)])
    # Zig names all 23 ways to fail.
    return re.sub(r"error\{[^}]*\}", "error{…}", line)


def printed(text):
    """What a program prints. One prints the name of this machine, and some print memory that is not theirs."""
    text = text.strip().replace(platform.node(), "HOSTNAME")
    return text if text.replace("\n", "").isprintable() and "\ufffd" not in text else None


def record(name, language):
    title, arguments, right = run.MISTAKES[name]
    file = BENCH / "mistakes" / f"{name}.{LANGUAGES[language]}"
    result = run.fate(language, name, arguments, right)
    if not file.is_file():
        return {"result": result}
    output = run.OUT / f"mistake-{name}-{run.label(language)}"
    warnings = ["-Wall", "-Wextra", "-Wno-unused-parameter"] if language in ("C", "C++") else []
    done = run.compiled("Zig, checked" if language == "Zig" else language, BENCH / "mistakes" / name, output, warnings)
    row = {"result": result, "code": file.read_text()}
    if done.returncode:
        return {**row, "compiler": said(done.stderr or done.stdout)}
    if "warning" in result:
        row["compiler"] = said(done.stderr)
    child = run.call([output, *arguments], timeout=60, cwd=run.OUT)
    if child.returncode:
        return {**row, "message": said(child.stderr), "status": child.returncode}
    return {**row, "output": printed(child.stdout or child.stderr)}


if __name__ == "__main__":
    run.OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        found = {name: {language: pool.submit(record, name, language) for language in LANGUAGES} for name in run.MISTAKES}
    result = [
        {"id": name, "title": run.MISTAKES[name][0], "arguments": run.MISTAKES[name][1], "programs": {language: row.result() for language, row in rows.items()}}
        for name, rows in found.items()
    ]
    Path("release/mistakes.json").write_text(json.dumps(result, indent=1, ensure_ascii=False) + "\n")
    print(len(result), "mistakes")
