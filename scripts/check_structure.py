#!/usr/bin/env python3
"""Enforce line, file-count, and branch-or-leaf directory rules."""

from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_LINES = 200
MAX_FILES_PER_DIRECTORY = 8

EXCLUDED_DIRECTORIES = {
    ".git",
    ".agents",
    ".claude",
    ".codex",
    ".cursor",
    ".idea",
    ".ruff_cache",
    ".pytest_cache",
    ".mypy_cache",
    ".venv",
    "venv",
    "node_modules",
    "dist",
    "test-results",
    "playwright-report",
    "coverage",
    "htmlcov",
    "staticfiles",
    "media",
    "__pycache__",
}
EXCLUDED_FILES = {".DS_Store", "Git.control"}
MIX_EXEMPT_DIRECTORIES = {Path("."), Path("pages"), Path("pages/public")}
LINE_EXCLUDED_FILES = {
    ".env",
    "yarn.lock",
    "package-lock.json",
    "poetry.lock",
    "Pipfile.lock",
}


def excluded_directory(path: Path) -> bool:
    relative = path.relative_to(ROOT)
    return any(part in EXCLUDED_DIRECTORIES for part in relative.parts)


def generated_for_line_check(path: Path) -> bool:
    relative = path.relative_to(ROOT)
    return "migrations" in relative.parts or relative.parts[:3] == (
        "pages",
        "public",
        "vendor",
    )


def iter_directories():
    for directory, subdirectories, _files in os.walk(ROOT):
        path = Path(directory)
        subdirectories[:] = [
            name
            for name in subdirectories
            if name not in EXCLUDED_DIRECTORIES and not (path / name).is_symlink()
        ]
        if not excluded_directory(path):
            yield path


def direct_files(directory: Path) -> list[Path]:
    return [
        path
        for path in directory.iterdir()
        if path.is_file() and not path.is_symlink() and path.name not in EXCLUDED_FILES
    ]


def direct_directories(directory: Path) -> list[Path]:
    return [
        path
        for path in directory.iterdir()
        if path.is_dir() and not path.is_symlink() and not excluded_directory(path)
    ]


def text_line_count(path: Path) -> int | None:
    if (
        path.name in LINE_EXCLUDED_FILES
        or generated_for_line_check(path)
        or path.suffix in {".png", ".jpg", ".jpeg", ".gif", ".ico", ".woff", ".woff2"}
    ):
        return None
    try:
        content = path.read_bytes()
    except OSError:
        return None
    if b"\0" in content:
        return None
    try:
        return len(content.decode("utf-8").splitlines())
    except UnicodeDecodeError:
        return None


def main() -> int:
    line_violations = []
    directory_violations = []
    mixed_violations = []
    text_files = 0
    directories = 0
    largest = []

    for directory in iter_directories():
        files = direct_files(directory)
        directories += 1
        relative_directory = directory.relative_to(ROOT)
        if len(files) > MAX_FILES_PER_DIRECTORY:
            directory_violations.append((len(files), relative_directory))
        subdirectories = direct_directories(directory)
        if (
            files
            and subdirectories
            and relative_directory not in MIX_EXEMPT_DIRECTORIES
        ):
            mixed_violations.append(relative_directory)
        for path in files:
            count = text_line_count(path)
            if count is None:
                continue
            text_files += 1
            relative = path.relative_to(ROOT)
            largest.append((count, relative))
            if count > MAX_LINES:
                line_violations.append((count, relative))

    for count, path in sorted(directory_violations, reverse=True):
        print(f"ERROR {path}/: {count} direct files (limit {MAX_FILES_PER_DIRECTORY})")
    for count, path in sorted(line_violations, reverse=True):
        print(f"ERROR {path}: {count} lines (limit {MAX_LINES})")
    for path in mixed_violations:
        print(f"ERROR {path}/: direct files and subdirectories are mixed")

    largest_count, largest_path = max(largest, default=(0, Path(".")))
    print(
        f"Checked {text_files} text files in {directories} directories; "
        f"largest file: {largest_path} ({largest_count} lines)."
    )
    if line_violations or directory_violations or mixed_violations:
        print(
            f"FAILED: {len(line_violations)} line violations, "
            f"{len(directory_violations)} file-count violations, "
            f"{len(mixed_violations)} mixed-directory violations."
        )
        return 1
    print(
        f"PASS: files <= {MAX_LINES} lines; directories contain "
        f"<= {MAX_FILES_PER_DIRECTORY} files and do not mix files with subdirectories."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
