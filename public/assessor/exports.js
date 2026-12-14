import { when } from './dashboard.js';

const COLUMNS = ['Name', 'Email', 'Attempt', 'Status', 'Submission time', 'Server mark', 'Server maximum', 'Checkpoint reached', 'Reset used', 'Started'];
const status = (a) => (a.status === 'open' ? 'Open draft, not submitted' : a.statusText);
const facts = (a, max) => [
  ['Status', status(a)],
  ['Submission time', a.status === 'submitted' ? when(a.submittedAt) : 'Not submitted'],
  ['Server mark', a.status === 'submitted' ? `${a.score} of ${max}` : 'Not marked'],
  ['Checkpoint reached', a.reached],
  ['Reset used', a.resetUsed ? 'Yes' : 'No'],
  ['Started', when(a.startedAt)],
];

const fileName = (kind) => `asopo-desk-records-${new Date().toISOString().slice(0, 10)}.${kind}`;

function save(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

const loaded = new Map();
function library(src) {
  if (!loaded.has(src)) {
    loaded.set(src, new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => { loaded.delete(src); reject(new Error(`could not load ${src}`)); };
      document.head.append(s);
    }));
  }
  return loaded.get(src);
}

const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

function csv(people, { max, fields }) {
  const rows = [[...COLUMNS, ...fields.map(([, label]) => label)]];
  for (const p of people) {
    for (const a of p.attempts) {
      rows.push([p.name, p.email, a.n, status(a), a.status === 'submitted' ? when(a.submittedAt) : '', a.status === 'submitted' ? a.score : '', max,
        a.reached, a.resetUsed ? 'Yes' : 'No', when(a.startedAt), ...fields.map(([k]) => a.written[k] || '')]);
    }
  }
  save(new Blob([`﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }), fileName('csv'));
}

async function docx(people, { title, max, fields }) {
  await library('/assessor/vendor/docx-9.16.1.js');
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = window.docx;
  const head = (text, level) => new Paragraph({ text, heading: level });
  const line = (label, value) => new Paragraph({ children: [new TextRun({ text: `${label}: `, bold: true }), new TextRun(String(value))] });
  const children = [head(title, HeadingLevel.TITLE)];
  for (const p of people) {
    children.push(head(p.name, HeadingLevel.HEADING_1), line('Email', p.email));
    for (const a of p.attempts) {
      children.push(head(`Attempt ${a.n}: ${status(a)}`, HeadingLevel.HEADING_2));
      facts(a, max).slice(1).forEach(([k, v]) => children.push(line(k, v)));
      for (const [k, label] of fields) {
        children.push(head(label, HeadingLevel.HEADING_3));
        (a.written[k] || 'Blank').split(/\r?\n/).forEach((t) => children.push(new Paragraph(t)));
      }
    }
  }
  const doc = new Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 22 }, paragraph: { spacing: { after: 100 } } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 } } }, children }],
  });
  save(await Packer.toBlob(doc), fileName('docx'));
}

async function fontData(url) {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function pdf(people, { title, max, fields }) {
  await library('/assessor/vendor/jspdf-4.2.1.min.js');
  const [regular, bold] = await Promise.all([fontData('/assessor/plex-sans-400.ttf'), fontData('/assessor/plex-sans-600.ttf')]);
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  doc.addFileToVFS('plex400.ttf', regular);
  doc.addFont('plex400.ttf', 'Plex', 'normal');
  doc.addFileToVFS('plex600.ttf', bold);
  doc.addFont('plex600.ttf', 'Plex', 'bold');
  const left = 18;
  const width = 174;
  let y = 20;
  const text = (value, size = 10, weight = 'normal', gap = 1.5) => {
    doc.setFont('Plex', weight);
    doc.setFontSize(size);
    const step = size * 0.48;
    for (const part of doc.splitTextToSize(String(value), width)) {
      if (y > 280) { doc.addPage(); y = 20; doc.setFont('Plex', weight); doc.setFontSize(size); }
      doc.text(part, left, y);
      y += step;
    }
    y += gap;
  };
  text(title, 14, 'bold', 6);
  people.forEach((p, i) => {
    if (i) { doc.addPage(); y = 20; }
    text(p.name, 13, 'bold', 0.5);
    text(p.email, 10, 'normal', 4);
    for (const a of p.attempts) {
      if (y > 240) { doc.addPage(); y = 20; }
      text(`Attempt ${a.n}`, 12, 'bold', 2);
      facts(a, max).forEach(([k, v]) => text(`${k}: ${v}`, 10, 'normal', 0.3));
      y += 3;
      for (const [k, label] of fields) {
        if (y > 265) { doc.addPage(); y = 20; }
        text(label, 10, 'bold', 0.5);
        text(a.written[k] || 'Blank', 10, 'normal', 3);
      }
      y += 4;
    }
  });
  doc.save(fileName('pdf'));
}

export const exportRecords = (format, people, cache) => ({ csv, docx, pdf })[format](people, cache);
