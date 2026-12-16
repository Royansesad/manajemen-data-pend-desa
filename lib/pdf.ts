import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {
  LETTER_TYPE_LABELS, VILLAGE_ADDRESS, VILLAGE_DISTRICT, VILLAGE_HEAD, VILLAGE_HEAD_NIP,
  VILLAGE_NAME, VILLAGE_REGENCY,
} from "./constants";
import type { LetterDetail } from "./data/letters";

function clean(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, "");
}

function wrap(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number, maxWidth: number): string[] {
  const words = clean(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function bodyForType(type: string): string {
  switch (type) {
    case "domisili": return "benar-benar berdomisili dan bertempat tinggal di wilayah Desa Sukamaju, Kecamatan Cisarua, Kabupaten Bogor.";
    case "usaha": return "benar-benar memiliki dan menjalankan usaha di wilayah Desa Sukamaju, Kecamatan Cisarua, Kabupaten Bogor.";
    case "tidak_mampu": return "berdasarkan data yang ada, yang bersangkutan termasuk dalam keluarga dengan kondisi ekonomi kurang mampu.";
    case "kelahiran": return "benar bahwa yang bersangkutan tercatat sebagai penduduk Desa Sukamaju dan data kelahiran telah sesuai dengan keterangan yang diberikan.";
    case "kematian": return "benar bahwa yang bersangkutan telah tercatat sebagai penduduk Desa Sukamaju dan telah meninggal dunia sesuai dengan keterangan keluarga.";
    case "pindah": return "benar bahwa yang bersangkutan tercatat sebagai penduduk Desa Sukamaju dan mengajukan permohonan pindah domisili.";
    case "pengantar": return "benar bahwa yang bersangkutan adalah warga Desa Sukamaju dan surat ini diberikan sebagai pengantar untuk keperluan administrasi.";
    default: return "benar bahwa yang bersangkutan adalah warga Desa Sukamaju dan keterangan ini diberikan sesuai dengan keperluan pemohon.";
  }
}

export async function generateLetterPdf(letter: LetterDetail): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${LETTER_TYPE_LABELS[letter.type] ?? "Surat"} - ${letter.ticketCode}`);
  pdf.setAuthor(VILLAGE_NAME);
  pdf.setSubject("Surat Keterangan Desa");
  const page = pdf.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const margin = 56;
  const maxWidth = width - margin * 2;
  const regular = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const ink = rgb(0.11, 0.13, 0.12);
  const muted = rgb(0.32, 0.35, 0.33);

  const center = (text: string, y: number, size: number, font = regular) => {
    const t = clean(text);
    page.drawText(t, { x: (width - font.widthOfTextAtSize(t, size)) / 2, y, size, font, color: ink });
  };

  // Kop surat
  center("PEMERINTAH KABUPATEN BOGOR", height - 56, 12, bold);
  center("KECAMATAN CISARUA", height - 72, 13, bold);
  center("DESA SUKAMAJU", height - 91, 17, bold);
  center(VILLAGE_ADDRESS, height - 106, 8.5, regular);
  page.drawLine({ start: { x: margin, y: height - 114 }, end: { x: width - margin, y: height - 114 }, thickness: 2, color: ink });
  page.drawLine({ start: { x: margin, y: height - 117.5 }, end: { x: width - margin, y: height - 117.5 }, thickness: 0.7, color: ink });

  // Judul
  const title = (LETTER_TYPE_LABELS[letter.type] ?? "Surat Keterangan").toUpperCase();
  const titleSize = 12.5;
  const titleWidth = bold.widthOfTextAtSize(clean(title), titleSize);
  page.drawText(clean(title), { x: (width - titleWidth) / 2, y: height - 148, size: titleSize, font: bold, color: ink });
  page.drawLine({ start: { x: (width - titleWidth) / 2, y: height - 152 }, end: { x: (width + titleWidth) / 2, y: height - 152 }, thickness: 0.8, color: ink });
  center(`Nomor: ${letter.letterNumber || "—"}`, height - 168, 10, regular);

  let y = height - 204;
  const drawParagraph = (text: string, indent = 0, size = 10.5, lineGap = 15) => {
    for (const line of wrap(text, regular, size, maxWidth - indent)) {
      if (y < 90) return;
      page.drawText(line, { x: margin + indent, y, size, font: regular, color: ink });
      y -= lineGap;
    }
  };
  const drawField = (label: string, value: string) => {
    page.drawText(clean(label), { x: margin + 24, y, size: 10.5, font: regular, color: ink });
    page.drawText(":", { x: margin + 150, y, size: 10.5, font: regular, color: ink });
    for (let i = 0; i < wrap(value || "—", regular, 10.5, maxWidth - 190).length; i++) {
      const part = wrap(value || "—", regular, 10.5, maxWidth - 190)[i];
      page.drawText(part, { x: margin + 162, y, size: 10.5, font: regular, color: ink });
      y -= 15;
    }
  };

  drawParagraph("Yang bertanda tangan di bawah ini:", 0);
  y -= 2;
  drawField("Nama", VILLAGE_HEAD);
  drawField("Jabatan", "Kepala Desa Sukamaju");
  drawField("Alamat Kantor", VILLAGE_ADDRESS);
  y -= 6;
  drawParagraph("Dengan ini menerangkan bahwa:", 0);
  y -= 4;
  drawField("Nama Lengkap", letter.applicantName);
  drawField("NIK", letter.applicantNik);
  drawField("Alamat", letter.applicantAddress);
  drawField("Nomor Telepon", letter.applicantPhone);
  y -= 8;
  drawParagraph(`Berdasarkan data kependudukan yang tercatat, yang bersangkutan ${bodyForType(letter.type)}`, 0);
  y -= 8;
  drawParagraph(`Surat keterangan ini dibuat untuk keperluan: ${letter.purpose}`, 0);
  if (letter.notes) {
    y -= 8;
    drawParagraph(`Catatan: ${letter.notes}`, 0);
  }
  y -= 8;
  drawParagraph("Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.", 0);

  // Tanda tangan
  const signY = Math.max(y - 36, 150);
  const signX = width - margin - 190;
  const issued = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date());
  page.drawText(`Sukamaju, ${clean(issued)}`, { x: signX, y: signY, size: 10.5, font: regular, color: ink });
  page.drawText("Kepala Desa Sukamaju", { x: signX, y: signY - 15, size: 10.5, font: regular, color: ink });
  page.drawText(clean(VILLAGE_HEAD), { x: signX, y: signY - 76, size: 10.5, font: bold, color: ink });
  page.drawLine({ start: { x: signX, y: signY - 80 }, end: { x: signX + 176, y: signY - 80 }, thickness: 0.6, color: ink });
  page.drawText(`NIP. ${clean(VILLAGE_HEAD_NIP)}`, { x: signX, y: signY - 92, size: 9, font: regular, color: muted });

  page.drawText(clean(`Dokumen dicetak melalui Sistem Informasi ${VILLAGE_NAME} • Kode tiket ${letter.ticketCode}`), {
    x: margin, y: 40, size: 7.5, font: regular, color: muted,
  });
  page.drawText(clean(`${VILLAGE_DISTRICT} • ${VILLAGE_REGENCY}`), { x: margin, y: 30, size: 7.5, font: regular, color: muted });

  return pdf.save();
}
