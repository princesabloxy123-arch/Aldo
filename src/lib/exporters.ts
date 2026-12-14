import { jsPDF } from 'jspdf';

function sanitizeFilename(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64) || 'apostila_prof_aldo';
}

function cleanPdfText(input: string): string {
  return String(input || '')
    .replace(/[✅✔]/g, '[OK]')
    .replace(/[❌✖]/g, '[X]')
    .replace(/[⚠️]/g, '[!]')
    .replace(/[📌🎯⚖️📚🔥💡📝➡️➜➤•]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, '');
}

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadAsPdf(
  title: string,
  contentMarkdown: string,
  studentName?: string
) {
  const safeTitle = cleanPdfText(title || 'Apostila Prof. Aldo Mauricio');
  const safeStudent = studentName ? cleanPdfText(studentName) : '';
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxLineWidth = pageWidth - margin * 2;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('PROF. ALDO MAURÍCIO - MATERIAL DE CONCURSO', margin, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(226, 232, 240);
  doc.text(
    safeStudent
      ? `Licenciado para: ${safeStudent} · Macapá/AP & Brasil`
      : 'Plataforma Oficial de Concursos · Macapá/AP & Brasil',
    margin,
    18
  );

  let y = 36;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(safeTitle, maxLineWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 7 + 4;

  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  const cleanLines = cleanPdfText(contentMarkdown)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .split('\n');

  for (const rawLine of cleanLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      y += 3;
      continue;
    }

    let fontSize = 10.5;
    let isBold = false;
    let textToRender = trimmed;

    if (trimmed.startsWith('# ')) {
      fontSize = 14;
      isBold = true;
      textToRender = trimmed.slice(2);
      y += 2;
    } else if (trimmed.startsWith('## ')) {
      fontSize = 12;
      isBold = true;
      textToRender = trimmed.slice(3);
      y += 2;
    } else if (trimmed.startsWith('### ')) {
      fontSize = 11;
      isBold = true;
      textToRender = trimmed.slice(4);
      y += 1;
    } else if (trimmed.startsWith('> ')) {
      fontSize = 10;
      isBold = true;
      textToRender = trimmed.slice(2);
    }

    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    const wrapped = doc.splitTextToSize(textToRender, maxLineWidth);

    for (const line of wrapped) {
      if (y > pageHeight - 18) {
        doc.addPage();
        y = 18;
      }
      doc.text(line, margin, y);
      y += fontSize * 0.48;
    }
    y += 1.5;
  }

  doc.save(`${sanitizeFilename(safeTitle)}.pdf`);
}

export function downloadAsWord(
  title: string,
  contentMarkdown: string,
  studentName?: string
) {
  const safeTitle = escapeHtml(title || 'Apostila Prof. Aldo Maurício');
  const safeStudent = studentName ? escapeHtml(studentName) : '';
  const escapedLines = (contentMarkdown || '')
    .split('\n')
    .map((line) => {
      const t = line.trim();
      const safe = t
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      if (safe.startsWith('# ')) return `<h1>${safe.slice(2)}</h1>`;
      if (safe.startsWith('## ')) return `<h2>${safe.slice(3)}</h2>`;
      if (safe.startsWith('### ')) return `<h3>${safe.slice(4)}</h3>`;
      if (safe.startsWith('- ')) return `<li>${safe.slice(2)}</li>`;
      if (safe.startsWith('&gt; ')) return `<blockquote>${safe.slice(5)}</blockquote>`;
      if (!safe) return '<br/>';
      return `<p>${safe}</p>`;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; color: #0f172a; line-height: 1.55; margin: 36px; }
  .header { border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 20px; }
  .brand { font-size: 12px; font-weight: bold; color: #b45309; text-transform: uppercase; letter-spacing: 0.08em; }
  h1 { font-size: 20px; color: #0f172a; margin-top: 18px; }
  h2 { font-size: 16px; color: #1e293b; margin-top: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  h3 { font-size: 14px; color: #334155; margin-top: 12px; }
  p, li { font-size: 12pt; }
  blockquote { background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px; margin: 10px 0; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">Prof. Aldo Maurício · Plataforma de Concursos (Macapá/AP & Brasil)</div>
    <h1>${safeTitle}</h1>
    <p style="font-size:10pt;color:#475569;">${safeStudent ? `Aluno licenciado: ${safeStudent}` : 'Material oficial para estudo'}</p>
  </div>
  ${escapedLines}
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFilename(title)}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCertificatePdf(cert: {
  studentName: string;
  concursoTitle: string;
  examDate: string;
  studyHours: number;
  honorNote: string;
  verificationCode: string;
}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Deep navy background & ornamental gold/emerald border
  doc.setFillColor(2, 6, 23);
  doc.rect(0, 0, w, h, 'F');

  doc.setDrawColor(52, 211, 153);
  doc.setLineWidth(1.5);
  doc.rect(10, 10, w - 20, h - 20);

  doc.setDrawColor(251, 191, 36);
  doc.setLineWidth(0.7);
  doc.rect(14, 14, w - 28, h - 28);

  // Header Crest Text
  doc.setTextColor(52, 211, 153);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('PLATAFORMA PROF. DR. ALDO MAURÍCIO · MACAPÁ / AP · CONCURSEIROS UNIDOS', w / 2, 28, {
    align: 'center',
  });

  doc.setTextColor(251, 191, 36);
  doc.setFont('times', 'bold');
  doc.setFontSize(28);
  doc.text('CERTIFICADO DE HONRARIA AOS CONCURSEIROS', w / 2, 46, { align: 'center' });

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(
    'Reconhecido nas Universidades do Amapá · Área Jurídica, Leis Institucionais e Governamentais',
    w / 2,
    56,
    { align: 'center' }
  );

  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.4);
  doc.line(50, 63, w - 50, 63);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text('Conferimos o presente Certificado de Honraria pós-prova ao(à) concurseiro(a):', w / 2, 78, {
    align: 'center',
  });

  doc.setTextColor(251, 191, 36);
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.text(cert.studentName.toUpperCase(), w / 2, 95, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12.5);
  const bodyText = `Pela dedicação exemplar, disciplina e conclusão da preparação jurídica e institucional com o Prof. Dr. Aldo Maurício para o certame "${cert.concursoTitle}", totalizando ${cert.studyHours} horas de estudo direcionado (Referência/Prova: ${cert.examDate}).`;
  const wrappedBody = doc.splitTextToSize(bodyText, w - 70);
  doc.text(wrappedBody, w / 2, 112, { align: 'center' });

  doc.setTextColor(167, 243, 208);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(11);
  const wrappedNote = doc.splitTextToSize(cert.honorNote, w - 80);
  doc.text(wrappedNote, w / 2, 136, { align: 'center' });

  // Signature block
  doc.setDrawColor(251, 191, 36);
  doc.line(w / 2 - 55, 166, w / 2 + 55, 166);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Prof. Dr. Aldo Maurício', w / 2, 173, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text('Especialista Jurídico · Leis Institucionais e Governamentais · Macapá / AP', w / 2, 179, {
    align: 'center',
  });

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(`Código de Autenticidade: ${cert.verificationCode}`, 22, h - 18);
  doc.text('Emitido pela Plataforma Prof. Dr. Aldo Maurício', w - 22, h - 18, { align: 'right' });

  doc.save(`certificado_honraria_${sanitizeFilename(cert.studentName)}.pdf`);
}
