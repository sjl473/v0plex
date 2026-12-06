#!/usr/bin/env python3
"""
7-convert-md-pandoc.py - Convert merged category markdown to PDF (typst) and DOCX.

Invoked by 6-generate-downloads.ts via the system python:

    python3 scripts/7-convert-md-pandoc.py <input.md> <out.pdf> <out.docx> <typst_path>

MODIFIED: Removed pypandoc dependency. Uses system pandoc (shutil.which) and
system typst directly. No venv, no binary downloads.

All intermediate files stay INSIDE the staging directory (the dir of input.md)
which lives under <projectRoot>/.cache/downloads-staging/<fileBase>/. Nothing is
written to system temp dirs — this avoids the pandoc+typst absolute-path
resolution bug where typst treats /var/folders/... as project-root-relative.

Pipeline:
  * PDF:  pandoc md -> .typ  (--extract-media=<staging>/media, images kept local)
          then typst compile --root <staging>  -> .pdf
          (a CJK font fallback is prepended to the .typ so Chinese renders)
  * DOCX: pandoc md -> .docx (--extract-media=<staging>/media)

Exits non-zero on conversion failure so the caller can skip the category.
"""

import os
import re
import shutil
import subprocess
import sys


CJK_FONT_CHAIN = (
    '"New Computer Modern", '
    '"Noto Sans CJK SC", "Noto Sans CJK TC", '
    '"Source Han Sans SC", "Source Han Sans CN", '
    '"PingFang SC", "Heiti SC", "SimHei", "Microsoft YaHei"'
)

# Markdown image: ![alt](url) or ![alt](url "title")
_IMAGE_RE = re.compile(r'!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^)]*")?\)')


def _ensure_ssl_certs() -> None:
    """No-op: SSL certs are managed by the system (ca-certificates package)."""
    pass


def resolve_pandoc_bin() -> str:
    """Return the absolute path to the system pandoc binary."""
    found = shutil.which("pandoc")
    if not found:
        raise RuntimeError("pandoc not found on PATH")
    return found


def materialize_abs_image_input(input_md: str) -> str:
    """Write a copy of input_md with all LOCAL image links made absolute.

    Gives pandoc a reliable, root-independent source for image embedding. The
    original input_md is NOT modified so the downloadable .md keeps relative
    links. Remote (http/s) and data: URLs are left untouched.
    """
    staging_dir = os.path.dirname(os.path.abspath(input_md))
    with open(input_md, "r", encoding="utf-8") as f:
        content = f.read()

    def _rewrite(match: "re.Match[str]") -> str:
        alt = match.group(1)
        url = match.group(2)
        if url.startswith(("http://", "https://", "data:", "/")):
            return match.group(0)
        abs_path = os.path.normpath(os.path.join(staging_dir, url))
        return f'![{alt}]({abs_path})'

    rewritten = _IMAGE_RE.sub(_rewrite, content)
    abs_input = os.path.join(staging_dir, "combined-abs.md")
    with open(abs_input, "w", encoding="utf-8") as f:
        f.write(rewritten)
    return abs_input


def prepend_cjk_font_header(typ_path: str) -> None:
    """Inject a CJK-safe font fallback at the top of the generated .typ file.

    pandoc's typst writer doesn't expose an easy header-injection hook, so we
    prepend the #set text directive directly. PingFang SC covers macOS; the
    Noto/Source Han entries cover Linux (Azure) once those fonts are installed.
    """
    with open(typ_path, "r", encoding="utf-8") as f:
        typ_content = f.read()
    font_directive = f"#set text(font: ({CJK_FONT_CHAIN}))\n"
    if "#set text(font:" not in typ_content:
        with open(typ_path, "w", encoding="utf-8") as f:
            f.write(font_directive + typ_content)


def rewrite_image_paths_relative(typ_path: str, root: str) -> None:
    """Convert absolute image paths in the .typ to root-relative paths.

    pandoc's typst writer emits absolute filesystem paths for extracted media,
    e.g.  image("/Users/.../staging/<hash>.png"). typst's --root option treats
    ALL paths (even absolute ones) as relative to root, so an absolute path
    gets prefixed again and resolves to root + /abs/path -> file not found.

    Rewriting to a path relative to <root> (e.g. "<hash>.png") lets typst find
    the image inside the staging dir. Images already outside root are left
    untouched (typst will refuse them, but that's a genuine error).
    """
    root_norm = os.path.normpath(root)
    with open(typ_path, "r", encoding="utf-8") as f:
        content = f.read()

    def _repl(match: "re.Match[str]") -> str:
        prefix = match.group(1)
        p = match.group(2)
        if os.path.isabs(p):
            norm = os.path.normpath(p)
            if norm.startswith(root_norm + os.sep) or norm == root_norm:
                rel = os.path.relpath(norm, root_norm)
                return prefix + '"' + rel + '"'
        return match.group(0)

    # Matches:  image("path"   and  image("path",
    content = re.sub(r'(image\()"([^"]+)"', _repl, content)
    with open(typ_path, "w", encoding="utf-8") as f:
        f.write(content)


def convert_to_pdf(abs_input: str, staging_dir: str, out_pdf: str, typst_path: str) -> None:
    """Two-step PDF: pandoc -> .typ (media kept in staging), then typst compile."""
    media_dir = os.path.join(staging_dir, "media")
    if os.path.exists(media_dir):
        shutil.rmtree(media_dir)
    os.makedirs(media_dir, exist_ok=True)

    typ_file = os.path.join(staging_dir, "out.typ")

    pandoc_bin = resolve_pandoc_bin()
    cmd = [
        pandoc_bin,
        abs_input,
        "-o", typ_file,
        "--extract-media=" + staging_dir,
        "--standalone",
        "--resource-path=" + staging_dir,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(
            "pandoc md->typ failed (exit %d): %s" % (proc.returncode, proc.stderr.strip())
        )

    prepend_cjk_font_header(typ_file)
    rewrite_image_paths_relative(typ_file, staging_dir)

    typst_cmd = [typst_path, "compile", "--root", staging_dir, typ_file, out_pdf]
    proc = subprocess.run(typst_cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(
            "typst compile failed (exit %d): %s" % (proc.returncode, proc.stderr.strip())
        )


def convert_to_docx(abs_input: str, staging_dir: str, out_docx: str) -> None:
    """DOCX via pandoc with media extracted into staging."""
    media_dir = os.path.join(staging_dir, "media")
    if os.path.exists(media_dir):
        shutil.rmtree(media_dir)
    os.makedirs(media_dir, exist_ok=True)

    pandoc_bin = resolve_pandoc_bin()
    cmd = [
        pandoc_bin,
        abs_input,
        "-o", out_docx,
        "--extract-media=" + staging_dir,
        "--standalone",
        "--resource-path=" + staging_dir,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(
            "pandoc md->docx failed (exit %d): %s" % (proc.returncode, proc.stderr.strip())
        )


def main() -> int:
    if len(sys.argv) < 5:
        print(
            "Usage: 7-convert-md-pandoc.py <input.md> <out.pdf> <out.docx> <typst_path>",
            file=sys.stderr,
        )
        return 1

    input_md = sys.argv[1]
    out_pdf = sys.argv[2]
    out_docx = sys.argv[3]
    typst_path = sys.argv[4]

    _ensure_ssl_certs()

    # System pandoc is expected on PATH (installed via apk in Docker).
    if not shutil.which("pandoc"):
        print("[convert-md-pandoc] pandoc not found on PATH", file=sys.stderr)
        return 1

    staging_dir = os.path.dirname(os.path.abspath(input_md))
    abs_input = materialize_abs_image_input(input_md)

    # PDF via typst (two-step, all files in staging).
    try:
        convert_to_pdf(abs_input, staging_dir, out_pdf, typst_path)
    except Exception as exc:  # noqa: BLE001
        print(f"[convert-md-pandoc] PDF conversion failed: {exc}", file=sys.stderr)
        return 2

    # DOCX.
    try:
        convert_to_docx(abs_input, staging_dir, out_docx)
    except Exception as exc:  # noqa: BLE001
        print(f"[convert-md-pandoc] DOCX conversion failed: {exc}", file=sys.stderr)
        return 3

    return 0


if __name__ == "__main__":
    sys.exit(main())
