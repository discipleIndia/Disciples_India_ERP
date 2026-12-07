import { appConfig } from '../config/appConfig';

export function createIdempotencyKey(prefix = 'IDEM') {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

/** Returns a Date as YYYY-MM-DD in the user's LOCAL time zone (not UTC). */
export function toLocalDateString(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/** Today's date (local time zone) as YYYY-MM-DD. */
export function todayLocal() {
  return toLocalDateString(new Date());
}

/**
 * Keeps only digits and limits length. For 10-digit Indian phone fields it also
 * strips a pasted country code / trunk prefix (e.g. "+91 98765 43210", "098765 43210").
 */
export function sanitizeDigits(value, maxLen) {
  let digits = String(value || '').replace(/\D/g, '');
  if (maxLen === 10 && digits.length > 10) {
    if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
    else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  }
  return digits.slice(0, maxLen);
}

export function formatDate(value) {
  if (!value) return '—';
  const str = String(value);
  const datePart = str.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${formatDate(toLocalDateString(d))} ${d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export function addMonthsToDate(dateStr, months = 4) {
  if (!dateStr) return '';
  const parts = String(dateStr).slice(0, 10).split('-');
  if (parts.length !== 3) return '';
  const y = Number(parts[0]);
  const m = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if ([y, m, day].some((n) => Number.isNaN(n))) return '';
  const target = new Date(y, m + Number(months || 4), 1);
  // Clamp to the last day of the target month (e.g. 31 Oct + 4 months -> 28/29 Feb)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return toLocalDateString(target);
}

export function resolveMimeType(file) {
  if (!file) return '';
  if (file.type) return file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  return '';
}

export function validateUploadFile(file, maxMb = appConfig.MAX_UPLOAD_SIZE_MB) {
  if (!file) return 'Please choose a file.';
  const mime = resolveMimeType(file);
  if (!appConfig.ALLOWED_FILE_TYPES.includes(mime)) {
    return 'Only PDF, JPG, PNG, and WEBP files are allowed.';
  }
  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > Number(maxMb)) {
    return `File size (${sizeMb.toFixed(2)} MB) exceeds the ${maxMb} MB limit.`;
  }
  return null;
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function exportToCsv(filename, rows) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]).filter((k) => !k.startsWith('_'));
  const escape = (val) => {
    let s = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    // Neutralise spreadsheet formula injection (values starting with = + - @ tab or CR)
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');

  // UTF-8 BOM so Excel shows ₹ and Indian-language names correctly
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Parses CSV text for question bank bulk upload with row-level validation.
 * Expected headers: QuestionType,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer,Marks,Difficulty
 */
export function parseQuestionsCsv(csvText) {
  const lines = String(csvText || '')
    .replace(/^\uFEFF/, '') // strip Excel UTF-8 BOM
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { rows: [], errors: [{ row: 0, error: 'CSV must contain a header row and at least one question row.' }] };
  }

  const splitCsvLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  // Normalise header names so "Question Type", "Correct Answer", etc. still map correctly
  const CANONICAL = ['QuestionType', 'Question', 'OptionA', 'OptionB', 'OptionC', 'OptionD', 'CorrectAnswer', 'Marks', 'Difficulty'];
  const headers = splitCsvLine(lines[0]).map((h) => {
    const key = h.trim().replace(/[\s_]/g, '').toLowerCase();
    return CANONICAL.find((c) => c.toLowerCase() === key) || h.trim();
  });
  const rows = [];
  const errors = [];

  for (let i = 1; i < lines.length; i++) {
    const vals = splitCsvLine(lines[i]);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] !== undefined ? vals[idx] : '';
    });

    const rowNum = i + 1;
    if (!obj.Question) {
      errors.push({ row: rowNum, error: 'Question text is required.' });
      continue;
    }
    const typeKey = String(obj.QuestionType || '').trim().toLowerCase().replace(/\s+/g, '');
    const TYPE_MAP = { mcq: 'MCQ', 'true/false': 'True/False', truefalse: 'True/False', shortanswer: 'Short Answer', short: 'Short Answer' };
    if (TYPE_MAP[typeKey]) obj.QuestionType = TYPE_MAP[typeKey];
    if (!['MCQ', 'True/False', 'Short Answer'].includes(obj.QuestionType)) {
      errors.push({ row: rowNum, error: `Invalid QuestionType "${obj.QuestionType}". Use MCQ, True/False, or Short Answer.` });
      continue;
    }
    if ((obj.QuestionType === 'MCQ' || obj.QuestionType === 'True/False') && !obj.CorrectAnswer) {
      errors.push({ row: rowNum, error: `CorrectAnswer is required for ${obj.QuestionType}.` });
      continue;
    }
    if (obj.QuestionType === 'MCQ' && (!obj.OptionA || !obj.OptionB)) {
      errors.push({ row: rowNum, error: 'OptionA and OptionB are required for MCQ.' });
      continue;
    }
    if (obj.QuestionType === 'MCQ') {
      // Allow the correct answer to be given as a letter (A/B/C/D) instead of the full option text
      const letter = String(obj.CorrectAnswer).trim().toUpperCase();
      if (/^[ABCD]$/.test(letter) && obj[`Option${letter}`]) {
        obj.CorrectAnswer = obj[`Option${letter}`];
      }
      const opts = [obj.OptionA, obj.OptionB, obj.OptionC, obj.OptionD].filter(Boolean).map((o) => o.trim().toLowerCase());
      if (!opts.includes(String(obj.CorrectAnswer).trim().toLowerCase())) {
        errors.push({ row: rowNum, error: 'CorrectAnswer must match one of the options (or be A, B, C or D).' });
        continue;
      }
    }
    if (obj.QuestionType === 'True/False') {
      const tf = String(obj.CorrectAnswer).trim().toLowerCase();
      if (!['true', 'false'].includes(tf)) {
        errors.push({ row: rowNum, error: 'CorrectAnswer for True/False must be True or False.' });
        continue;
      }
      obj.CorrectAnswer = tf === 'true' ? 'True' : 'False';
    }
    const marks = Number(obj.Marks || 1);
    if (Number.isNaN(marks) || marks <= 0) {
      errors.push({ row: rowNum, error: 'Marks must be a positive number.' });
      continue;
    }

    rows.push({
      QuestionType: obj.QuestionType,
      Question: obj.Question,
      OptionA: obj.OptionA || '',
      OptionB: obj.OptionB || '',
      OptionC: obj.OptionC || '',
      OptionD: obj.OptionD || '',
      CorrectAnswer: obj.CorrectAnswer || '',
      Marks: marks,
      Difficulty: obj.Difficulty || 'Medium',
      Active: true,
    });
  }

  return { rows, errors };
}

/** Formats a number as Indian Rupees, e.g. 25000 -> "₹25,000". Non-numeric values are returned as-is. */
export function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function getStatusBadgeTone(status) {
  const s = String(status || '').toLowerCase();
  if (['completed', 'verified', 'selected', 'pass', 'deployed', 'accepted', 'joined', 'active', 'evaluated'].includes(s)) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (['ongoing', 'under verification', 'submitted', 'released', 'ready for deployment', 'interested', 'registered'].includes(s)) {
    return 'bg-sky-50 text-sky-700 border-sky-200';
  }
  if (['pending', 'on hold', 'rescheduled', 'follow-up required', 'need more information', 'draft', 'pending evaluation', 'not started', 'not assigned', 'not joined', 'deployment pending'].includes(s)) {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  if (['rejected', 'fail', 'dropped', 'cancelled', 'missed', 'expired', 'not interested', 'deployment cancelled', 'inactive'].includes(s)) {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

/**
 * Downscales large camera / gallery photos before upload (keeps Drive storage small and uploads fast).
 * PDFs and small images are returned unchanged.
 */
export async function compressImageFile(file, maxDim = 1400, quality = 0.85) {
  try {
    if (!file || !String(file.type || '').startsWith('image/') || file.type === 'image/gif') return file;
    if (file.size < 350 * 1024) return file;
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return file;
    const base = String(file.name || 'photo').replace(/\.[^.]+$/, '');
    return new File([blob], `${base}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
