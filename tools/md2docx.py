"""TEZ.md → TEZ.docx dönüştürücü (python-docx, dış bağımlılık yok).

Kullanım:
    python tools/md2docx.py                  # TEZ.md → TEZ.docx
    python tools/md2docx.py girdi.md cikti.docx
    python tools/md2docx.py --no-notes       # "YAZIM NOTLARI" bölümünü atla

Desteklenen Markdown alt kümesi: başlıklar (# ## ###), paragraf, madde işaretli
liste (-), tablolar (| ... |), kod blokları (```), alıntı (>), yatay çizgi (---),
satır içi **kalın** ve `kod`.

Biçim varsayılanları bitirme tezi için: Times New Roman 12 pt, 1,5 satır aralığı,
iki yana yaslı, sol kenar 3 cm / diğerleri 2,5 cm, A4.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

FONT = "Times New Roman"
MONO = "Consolas"

BOLD_RE = re.compile(r"\*\*(.+?)\*\*")
CODE_RE = re.compile(r"`([^`]+)`")
TABLE_SEP_RE = re.compile(r"^\|[\s:|-]+\|$")


def set_run(run, *, size=12, bold=False, italic=False, mono=False, color=None):
    name = MONO if mono else FONT
    run.font.name = name
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = color
    # Doğu Asya/hAnsi eşlemesi: Word'ün fallback fontuna düşmesini engeller.
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = rpr.makeelement(qn("w:rFonts"), {})
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs"):
        rfonts.set(qn(attr), name)


def set_style_font(style, *, size, bold=False, italic=False, color=None):
    style.font.name = FONT
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.italic = italic
    if color is not None:
        style.font.color.rgb = color
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = rpr.makeelement(qn("w:rFonts"), {})
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs"):
        rfonts.set(qn(attr), FONT)


def _add_code_runs(paragraph, text, *, size, italic, bold):
    """Bir metin parçasını `kod` aralıklarına göre böler."""
    pos = 0
    for m in CODE_RE.finditer(text):
        if m.start() > pos:
            run = paragraph.add_run(text[pos : m.start()])
            set_run(run, size=size, bold=bold, italic=italic)
        run = paragraph.add_run(m.group(1))
        set_run(run, size=size - 1, bold=bold, italic=italic, mono=True)
        pos = m.end()
    if pos < len(text):
        run = paragraph.add_run(text[pos:])
        set_run(run, size=size, bold=bold, italic=italic)


def add_inline(paragraph, text, *, size=12, italic=False):
    """**kalın** ve `kod` parçalarını ayrı run olarak ekler (iç içe destekler)."""
    pos = 0
    for m in BOLD_RE.finditer(text):
        if m.start() > pos:
            _add_code_runs(paragraph, text[pos : m.start()], size=size, italic=italic, bold=False)
        _add_code_runs(paragraph, m.group(1), size=size, italic=italic, bold=True)
        pos = m.end()
    if pos < len(text):
        _add_code_runs(paragraph, text[pos:], size=size, italic=italic, bold=False)


def split_table_row(line: str) -> list[str]:
    """Kaçışlı boruları (\\|) koruyarak hücrelere ayırır."""
    inner = line.strip()
    if inner.startswith("|"):
        inner = inner[1:]
    if inner.endswith("|"):
        inner = inner[:-1]
    cells = re.split(r"(?<!\\)\|", inner)
    return [c.replace("\\|", "|").strip() for c in cells]


def strip_inline(text: str) -> str:
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"`([^`]+)`", r"\1", text)
    return text.replace("\\|", "|")


def build(src: Path, dst: Path, drop_notes: bool) -> tuple[int, int]:
    lines = src.read_text(encoding="utf-8").splitlines()

    doc = Document()

    # --- Sayfa düzeni (A4, tez kenar boşlukları) ---
    sec = doc.sections[0]
    sec.page_width = Cm(21)
    sec.page_height = Cm(29.7)
    sec.left_margin = Cm(3)
    sec.right_margin = Cm(2.5)
    sec.top_margin = Cm(2.5)
    sec.bottom_margin = Cm(2.5)

    # --- Stiller ---
    normal = doc.styles["Normal"]
    set_style_font(normal, size=12)
    pf = normal.paragraph_format
    pf.line_spacing = 1.5
    pf.space_after = Pt(6)
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    for lvl, size in ((1, 14), (2, 12), (3, 12)):
        st = doc.styles[f"Heading {lvl}"]
        set_style_font(st, size=size, bold=True, color=RGBColor(0, 0, 0))
        st.paragraph_format.keep_with_next = True
        st.paragraph_format.space_before = Pt(12 if lvl == 1 else 10)
        st.paragraph_format.space_after = Pt(6)
        st.paragraph_format.line_spacing = 1.5
        st.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

    for name in ("List Bullet",):
        try:
            st = doc.styles[name]
            set_style_font(st, size=12)
            st.paragraph_format.line_spacing = 1.5
            st.paragraph_format.space_after = Pt(3)
        except KeyError:
            pass

    title_done = False
    in_notes = False
    in_code = False
    code_buf: list[str] = []
    i = 0
    n_tables = 0

    while i < len(lines):
        raw = lines[i]
        line = raw.rstrip()

        # --- Kod bloğu ---
        if line.strip().startswith("```"):
            if in_code:
                para = doc.add_paragraph()
                para.paragraph_format.line_spacing = 1.0
                para.paragraph_format.space_after = Pt(8)
                para.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
                run = para.add_run("\n".join(code_buf))
                set_run(run, size=9, mono=True)
                code_buf = []
                in_code = False
            else:
                in_code = True
                code_buf = []
            i += 1
            continue
        if in_code:
            code_buf.append(raw)
            i += 1
            continue

        stripped = line.strip()

        # --- Yatay çizgi ---
        if re.fullmatch(r"-{3,}|\*{3,}", stripped):
            i += 1
            continue

        # --- Başlıklar ---
        m = re.match(r"^(#{1,3})\s+(.*)$", stripped)
        if m:
            level = len(m.group(1))
            text = strip_inline(m.group(2)).strip()
            if level == 1 and not title_done:
                # Belge başlığı: ortalı, 16 pt
                para = doc.add_paragraph()
                para.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
                para.paragraph_format.space_before = Pt(0)
                para.paragraph_format.space_after = Pt(18)
                run = para.add_run(text)
                set_run(run, size=16, bold=True)
                title_done = True
            else:
                if level == 1:
                    in_notes = text.upper().startswith("YAZIM NOTLARI")
                    if drop_notes and in_notes:
                        i += 1
                        continue
                    doc.add_page_break()
                para = doc.add_heading(level=level)
                add_inline(para, text, size=14 if level == 1 else 12)
            i += 1
            continue

        if drop_notes and in_notes:
            i += 1
            continue

        # --- Tablo ---
        if stripped.startswith("|") and i + 1 < len(lines) and TABLE_SEP_RE.match(
            lines[i + 1].strip()
        ):
            header = split_table_row(stripped)
            rows = []
            j = i + 2
            while j < len(lines) and lines[j].strip().startswith("|"):
                rows.append(split_table_row(lines[j].strip()))
                j += 1

            width = len(header)
            table = doc.add_table(rows=1, cols=width)
            table.style = "Table Grid"
            table.alignment = WD_TABLE_ALIGNMENT.CENTER

            for idx, cell_text in enumerate(header):
                cell = table.rows[0].cells[idx]
                cell.text = ""
                para = cell.paragraphs[0]
                para.paragraph_format.line_spacing = 1.0
                para.paragraph_format.space_after = Pt(0)
                run = para.add_run(strip_inline(cell_text))
                set_run(run, size=9, bold=True)

            for row in rows:
                cells = table.add_row().cells
                for idx in range(width):
                    cell = cells[idx]
                    cell.text = ""
                    para = cell.paragraphs[0]
                    para.paragraph_format.line_spacing = 1.0
                    para.paragraph_format.space_after = Pt(0)
                    value = row[idx] if idx < len(row) else ""
                    add_inline(para, value, size=9)

            doc.add_paragraph()
            n_tables += 1
            i = j
            continue

        # --- Alıntı ---
        if stripped.startswith(">"):
            text = stripped.lstrip("> ").strip()
            if text:
                para = doc.add_paragraph()
                para.paragraph_format.left_indent = Cm(1)
                para.paragraph_format.space_after = Pt(6)
                add_inline(para, text, size=11, italic=True)
            i += 1
            continue

        # --- Madde işaretli liste ---
        if re.match(r"^[-*]\s+", stripped):
            text = re.sub(r"^[-*]\s+", "", stripped)
            para = doc.add_paragraph(style="List Bullet")
            para.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
            add_inline(para, text)
            i += 1
            continue

        # --- Boş satır ---
        if not stripped:
            i += 1
            continue

        # --- Paragraf ---
        para = doc.add_paragraph()
        add_inline(para, stripped)
        i += 1

    doc.save(dst)
    return len(doc.paragraphs), n_tables


def main(argv: list[str]) -> int:
    args = [a for a in argv[1:] if not a.startswith("--")]
    drop_notes = "--no-notes" in argv

    src = Path(args[0]) if args else Path("TEZ.md")
    dst = Path(args[1]) if len(args) > 1 else src.with_suffix(".docx")

    if not src.exists():
        print(f"HATA: {src} bulunamadi")
        return 1

    paragraphs, tables = build(src, dst, drop_notes)
    size_kb = dst.stat().st_size / 1024
    print(f"OK  {src} -> {dst}")
    print(f"    paragraf: {paragraphs} | tablo: {tables} | boyut: {size_kb:.1f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
