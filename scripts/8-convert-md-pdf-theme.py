#!/usr/bin/env python3
"""
8-convert-md-pdf-theme.py - Render merged category markdown to PDF/DOCX using a
PDF theme (CSS).

Usage:
    <venv-python> scripts/8-convert-md-pdf-theme.py <input.md> <out.pdf> <out.docx> <theme>

<theme> may be:
    - a PDF theme .css file path
    - a PDF theme directory (its <name>.css is used)
    - a theme name (e.g. "github") resolved from a built-in markdown2pdf-theme dir

Output:
    out.pdf  : themed PDF via headless Chromium on self-contained HTML+CSS
    out.docx : Word doc whose styles (fonts/colors) are derived from the CSS
               via a generated reference.docx. CSS layout is NOT applied to
               DOCX (Word does not consume CSS); only style-level theming.

A cache dir (<projectRoot>/.cache/markdown2pdf-theme/<theme>) holds generated HTML and the
reference.docx so repeated builds are fast. Nothing is written to system tmp.
"""

import os
import re
import shutil
import subprocess
import sys


def _resolve_theme(theme_arg: str, project_root: str) -> str:
    """Resolve <theme> argument to an absolute .css path."""
    candidates = [theme_arg]
    # If a bare name like "github", look inside a project markdown2pdf-theme dir.
    themes_dir = os.path.join(project_root, "markdown2pdf-theme")
    candidates.append(os.path.join(themes_dir, theme_arg, theme_arg + ".css"))
    candidates.append(os.path.join(themes_dir, theme_arg + ".css"))
    for c in candidates:
        if os.path.isfile(c):
            return os.path.abspath(c)
        # If it's a dir, pick <dir>/<basename>.css
        if os.path.isdir(c):
            base = os.path.basename(os.path.normpath(c))
            inner = os.path.join(c, base + ".css")
            if os.path.isfile(inner):
                return os.path.abspath(inner)
    raise FileNotFoundError(f"Theme CSS not found for: {theme_arg}")


def _find_pandoc() -> str:
    found = shutil.which("pandoc")
    if found:
        return found
    raise RuntimeError("pandoc not found on PATH")


def _find_chrome() -> str:
    """Locate a Chrome/Chromium binary on macOS/Linux."""
    for name in ("google-chrome", "chromium", "chromium-browser"):
        found = shutil.which(name)
        if found:
            return found
    mac_paths = [
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ]
    for p in mac_paths:
        if os.path.isfile(p):
            return p
    raise RuntimeError(
        "No Chrome/Chromium binary found. Install chromium or set PATH."
    )


# ---------------------------------------------------------------------------
# CSS parsing -> style properties for reference.docx
# ---------------------------------------------------------------------------

def _strip_comments(css: str) -> str:
    return re.sub(r"/\*[\s\S]*?\*/", "", css)


def _rule_value(css: str, selector: str, prop: str) -> str | None:
    """Return the LAST matching value of `prop` within `selector`'s block.

    Last-wins mimics CSS cascade for our simple regex parser. We do not handle
    specificity/media queries; this is good enough for theming a reference doc.
    """
    # Escape regex metachars in selector loosely.
    pat = re.compile(
        re.escape(selector) + r"\s*\{([^}]*)\}", re.IGNORECASE
    )
    value = None
    for block in pat.findall(css):
        m = re.search(rf"{re.escape(prop)}\s*:\s*([^;]+);", block, re.IGNORECASE)
        if m:
            value = m.group(1).strip()
    return value


def _first_font(font_family: str | None) -> str | None:
    if not font_family:
        return None
    # Take the first font name, strip quotes.
    first = font_family.split(",")[0].strip().strip("\"'")
    return first or None


def _parse_color(val: str | None) -> tuple[int, int, int] | None:
    if not val:
        return None
    v = val.strip()
    if v.startswith("#"):
        h = v[1:]
        if len(h) == 3:
            h = "".join(c * 2 for c in h)
        if len(h) == 6:
            try:
                return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
            except ValueError:
                return None
    m = re.match(r"rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)", v)
    if m:
        return (int(m.group(1)), int(m.group(2)), int(m.group(3)))
    return None


def _font_size_pt(val: str | None, default: float) -> float:
    if not val:
        return default
    m = re.match(r"([\d.]+)\s*(px|pt|rem|em)?", val.strip())
    if not m:
        return default
    num = float(m.group(1))
    unit = m.group(2) or "px"
    if unit == "px":
        return num * 0.75  # 96dpi -> 72pt
    if unit == "pt":
        return num
    if unit in ("rem", "em"):
        return num * 12.0  # assume 16px root ~ 12pt
    return default


def parse_theme_props(css_path: str) -> dict:
    """Extract key typographic properties from a PDF theme CSS for DOCX theming."""
    with open(css_path, "r", encoding="utf-8", errors="replace") as f:
        css = _strip_comments(f.read())

    body_font = _first_font(_rule_value(css, "body", "font-family"))
    body_color = _parse_color(_rule_value(css, "body", "color"))
    body_size = _font_size_pt(_rule_value(css, "body", "font-size"), 11.0)

    mono_font = _first_font(_rule_value(css, "code", "font-family"))
    if not mono_font:
        mono_font = _first_font(_rule_value(css, "pre", "font-family"))

    link_color = _parse_color(_rule_value(css, "a", "color"))

    headings = {}
    for i in range(1, 7):
        sel = f"h{i}"
        # headings are often grouped e.g. "h1,\nh2,"; try solo block too.
        font = _first_font(_rule_value(css, sel, "font-family"))
        color = _parse_color(_rule_value(css, sel, "color"))
        size = _font_size_pt(_rule_value(css, sel, "font-size"), 0.0)
        if font or color or size:
            headings[i] = {"font": font, "color": color, "size": size}

    return {
        "body_font": body_font,
        "body_color": body_color,
        "body_size": body_size,
        "mono_font": mono_font,
        "link_color": link_color,
        "headings": headings,
    }


# ---------------------------------------------------------------------------
# reference.docx generation
# ---------------------------------------------------------------------------

def ensure_reference_docx(cache_dir: str, pandoc_bin: str, css_path: str) -> str:
    """Generate (and cache) a reference.docx themed from CSS via python-docx."""
    ref_path = os.path.join(cache_dir, "reference.docx")
    marker = os.path.join(cache_dir, ".reference-stamp")
    if (
        os.path.isfile(ref_path)
        and os.path.isfile(marker)
        and os.path.getmtime(marker) >= os.path.getmtime(css_path)
    ):
        return ref_path  # cached and up-to-date

    os.makedirs(cache_dir, exist_ok=True)
    # Start from pandoc's default reference doc.
    default_ref = os.path.join(cache_dir, "default-reference.docx")
    with open(default_ref, "wb") as f:
        subprocess.run(
            [pandoc_bin, "--print-default-data-file", "reference.docx"],
            stdout=f, check=True,
        )

    from docx import Document  # noqa: WPS433
    from docx.shared import Pt, RGBColor  # noqa: WPS433

    props = parse_theme_props(css_path)
    doc = Document(default_ref)

    styles = doc.styles

    def _set_font(style, font_name, color, size_pt=None):
        font = getattr(style, "font", None)
        if font is None:
            return
        if font_name:
            font.name = font_name
        if color:
            font.color.rgb = RGBColor(*color)
        if size_pt:
            font.size = Pt(size_pt)

    # Normal / body
    try:
        normal = styles["Normal"]
        _set_font(normal, props["body_font"], props["body_color"], props["body_size"])
    except KeyError:
        pass

    # Headings
    for level, h in props["headings"].items():
        name = f"Heading {level}"
        try:
            st = styles[name]
        except KeyError:
            continue
        font = h["font"] or props["body_font"]
        _set_font(st, font, h["color"], h["size"] or None)

    # Code / Verbatim Char
    for code_name in ("Verbatim Char", "Source Code"):
        try:
            st = styles[code_name]
            _set_font(st, props["mono_font"], None)
        except KeyError:
            pass

    # Hyperlink
    if props["link_color"]:
        for link_name in ("Hyperlink",):
            try:
                st = styles[link_name]
                font = getattr(st, "font", None)
                if font is not None:
                    font.color.rgb = RGBColor(*props["link_color"])
            except KeyError:
                pass

    doc.save(ref_path)
    with open(marker, "w") as f:
        f.write(css_path + "\n")
    return ref_path


# ---------------------------------------------------------------------------
# Conversion
# ---------------------------------------------------------------------------

def convert_pdf_themed(
    input_md: str, css_path: str, out_pdf: str, cache_dir: str, project_root: str
) -> None:
    """markdown -> self-contained HTML(+CSS) -> PDF via headless Chromium."""
    pandoc_bin = _find_pandoc()
    # Write the HTML next to the input .md (the staging dir) so that
    # (a) pandoc --resource-path can resolve relative image links, and
    # (b) any image that --embed-resources fails to inline stays reachable
    #     by Chrome via its file:// location relative to images/.
    input_dir = os.path.dirname(os.path.abspath(input_md))
    html_path = os.path.join(input_dir, "themed.html")
    # Include the CSS file's directory in resource-path so that pandoc's
    # --embed-resources can find and inline the @font-face woff2 files
    # (./fonts/*.woff2 referenced relative to the CSS file).
    css_dir = os.path.dirname(os.path.abspath(css_path))

    cmd = [
        pandoc_bin,
        input_md,
        "-o", html_path,
        "--standalone",
        "--embed-resources",
        "--resource-path=" + css_dir + os.pathsep + input_dir,
        "--css=" + css_path,
        "--mathml",
        "--metadata", "title= ",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(
            f"pandoc md->html failed ({proc.returncode}): {proc.stderr.strip()}"
        )

    chrome = _find_chrome()
    url = "file://" + html_path
    pdf_cmd = [
        chrome,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--no-pdf-header-footer",
        "--print-to-pdf=" + os.path.abspath(out_pdf),
        "--run-all-compositor-stages-before-draw",
        "--virtual-time-budget=15000",
        url,
    ]
    proc = subprocess.run(pdf_cmd, capture_output=True, text=True)
    if proc.returncode != 0 or not os.path.isfile(out_pdf):
        raise RuntimeError(
            f"chrome headless PDF failed ({proc.returncode}): {proc.stderr.strip()}"
        )


def convert_docx_themed(
    input_md: str, css_path: str, out_docx: str, cache_dir: str
) -> None:
    """markdown -> DOCX using a CSS-themed reference.docx."""
    pandoc_bin = _find_pandoc()
    ref_doc = ensure_reference_docx(cache_dir, pandoc_bin, css_path)
    cmd = [
        pandoc_bin,
        input_md,
        "-o", out_docx,
        "--reference-doc=" + ref_doc,
        "--standalone",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(
            f"pandoc md->docx (themed) failed ({proc.returncode}): {proc.stderr.strip()}"
        )


def main() -> int:
    if len(sys.argv) < 5:
        print(
            "Usage: 8-convert-md-pdf-theme.py <input.md> <out.pdf> <out.docx> <theme>",
            file=sys.stderr,
        )
        return 1

    input_md = sys.argv[1]
    out_pdf = sys.argv[2]
    out_docx = sys.argv[3]
    theme_arg = sys.argv[4]

    _here = os.path.abspath(__file__)
    project_root = os.path.dirname(os.path.dirname(_here))
    css_path = _resolve_theme(theme_arg, project_root)
    theme_name = os.path.splitext(os.path.basename(css_path))[0]
    cache_dir = os.path.join(project_root, ".cache", "markdown2pdf-theme", theme_name)
    os.makedirs(cache_dir, exist_ok=True)

    print(f"[convert-md-pdf-theme] theme: {css_path}")

    try:
        convert_pdf_themed(input_md, css_path, out_pdf, cache_dir, project_root)
    except Exception as exc:  # noqa: BLE001
        print(f"[convert-md-pdf-theme] PDF failed: {exc}", file=sys.stderr)
        return 2

    try:
        convert_docx_themed(input_md, css_path, out_docx, cache_dir)
    except Exception as exc:  # noqa: BLE001
        print(f"[convert-md-pdf-theme] DOCX failed: {exc}", file=sys.stderr)
        return 3

    return 0


if __name__ == "__main__":
    sys.exit(main())
