/** CSV and minimal PDF builders for owner report exports. No third-party libraries. */

export function toCsv(rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => {
    let s = v === null || v === undefined ? "" : String(v);
    // Neutralise spreadsheet formula injection from customer-entered text.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM so Excel opens UTF-8 (peso sign, accents) correctly.
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

/** Characters outside Latin-1 are not in the standard PDF fonts, so map the common ones. */
function pdfText(s: string) {
  return s
    .replace(/₱/g, "PHP ")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, "...")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\x20-\x7e]/g, "?")
    .replace(/([\\()])/g, "\\$1");
}

export type PdfLine = { text: string; size?: number; bold?: boolean; gap?: number; columns?: { text: string; x: number; align?: "left" | "right" }[] };

/**
 * Builds a simple A4 text PDF (Helvetica). Lines flow onto new pages automatically.
 * Columns let a line hold table cells at fixed x positions.
 */
export function buildPdf(lines: PdfLine[]): Uint8Array {
  const W = 595;
  const H = 842;
  const M = 48;
  const pages: string[] = [];
  let ops: string[] = [];
  let y = H - M;

  const width = (s: string, size: number) => s.length * size * 0.5;
  const draw = (t: string, x: number, size: number, bold: boolean, align: "left" | "right" = "left") => {
    const safe = pdfText(t);
    const tx = align === "right" ? x - width(t, size) : x;
    ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${tx.toFixed(1)} ${y.toFixed(1)} Td (${safe}) Tj ET`);
  };

  for (const l of lines) {
    const size = l.size ?? 10;
    const lead = size * 1.45 + (l.gap ?? 0);
    if (y - lead < M) {
      pages.push(ops.join("\n"));
      ops = [];
      y = H - M;
    }
    y -= lead;
    if (l.columns) l.columns.forEach((c) => draw(c.text, c.x, size, Boolean(l.bold), c.align));
    else if (l.text) draw(l.text, M, size, Boolean(l.bold));
  }
  pages.push(ops.join("\n"));

  const objects: string[] = [];
  const add = (body: string) => {
    objects.push(body);
    return objects.length;
  };
  const catalog = add("");
  const pagesObj = add("");
  const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const kids: number[] = [];
  pages.forEach((content, i) => {
    const footer = `BT /F1 8 Tf ${M} 24 Td (${pdfText(`Stickybuns Cafe - page ${i + 1} of ${pages.length}`)}) Tj ET`;
    const stream = `${content}\n${footer}`;
    const c = add(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
    kids.push(
      add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`),
    );
  });
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;

  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => (out += `${String(o).padStart(10, "0")} 00000 n \n`));
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Uint8Array(Buffer.from(out, "latin1"));
}
