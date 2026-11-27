export type PdfExportItem = {
  title: string;
  description: string | null;
  url: string | null;
};

function stamp() {
  return new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

async function logoImage() {
  const response = await fetch("/icon-512.png").catch(() => null);
  if (!response?.ok) return null;
  const blob = await response.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  }).catch(() => "");
  return dataUrl ? loadImage(dataUrl) : null;
}

/**
 * Builds a branded, paginated PDF with a clickable title / description / link
 * table. jsPDF is loaded only when someone actually exports, so it never adds
 * weight to the normal app shell.
 */
export async function downloadItemsPdf(items: PdfExportItem[]) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const logo = await logoImage();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const generated = stamp();

  function header() {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, 40, "F");
    if (logo) doc.addImage(logo, "PNG", 14, 11, 13, 13);
    doc.setTextColor(28, 23, 43);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.text("LinkVault", 31, 21);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(112, 104, 132);
    doc.text("YOUR INTERNET, BEAUTIFULLY FILED", 31, 27);
    doc.setFontSize(8);
    doc.text(`Exported ${generated}`, pageWidth - 14, 19, { align: "right" });
    doc.text(`${items.length} ${items.length === 1 ? "item" : "items"}`, pageWidth - 14, 25, {
      align: "right",
    });
    doc.setDrawColor(228, 224, 238);
    doc.setLineWidth(0.3);
    doc.line(14, 36, pageWidth - 14, 36);
  }

  function footer(page: number) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(136, 128, 153);
    doc.text("LinkVault · your collection belongs to you", 14, pageHeight - 10);
    doc.text(`Page ${page}`, pageWidth - 14, pageHeight - 10, { align: "right" });
  }

  const rows = items.map((item, index) => [
    String(index + 1),
    item.title,
    item.description?.trim() || "—",
    item.url || "—",
  ]);

  autoTable(doc, {
    startY: 44,
    margin: { top: 44, right: 14, bottom: 18, left: 14 },
    head: [["#", "Title", "Description", "Link"]],
    body: rows.length ? rows : [["", "Nothing exported yet", "", ""]],
    theme: "grid",
    showHead: "everyPage",
    styles: {
      font: "helvetica",
      fontSize: 8,
      lineColor: [232, 228, 240],
      lineWidth: 0.2,
      cellPadding: 3,
      overflow: "linebreak",
      textColor: [48, 43, 62],
      valign: "top",
    },
    headStyles: {
      fillColor: [116, 88, 232],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
      cellPadding: 3,
    },
    alternateRowStyles: { fillColor: [249, 247, 253] },
    columnStyles: {
      0: { cellWidth: 12, halign: "center", textColor: [125, 116, 145] },
      1: { cellWidth: 43, fontStyle: "bold" },
      2: { cellWidth: 68 },
      3: { cellWidth: "auto", textColor: [86, 62, 190] },
    },
    didDrawPage: () => {
      header();
      footer(doc.getCurrentPageInfo().pageNumber);
    },
    didDrawCell: (data) => {
      if (data.section !== "body" || data.column.index !== 3) return;
      const url = String(data.cell.raw ?? "");
      if (!/^https?:\/\//i.test(url)) return;
      doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, { url });
    },
  });

  doc.setProperties({
    title: "LinkVault export",
    subject: "Saved links, titles and descriptions",
    author: "LinkVault",
    creator: "LinkVault",
  });
  doc.save(`linkvault-${new Date().toISOString().slice(0, 10)}.pdf`);
}
