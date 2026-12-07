import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, FileUp, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { useAuth } from '../context/AuthContext';
import { Card, PageHeader } from '../components/common/UIPrimitives';
import { mergeFormConfig, useRegistrationConfig } from '../hooks/useRegistrationConfig';
import { DEFAULT_FORM_CONFIG } from '../config/seedData';

const CUSTOM_TYPES = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone (10 digits)' },
  { value: 'select', label: 'Dropdown list' },
];

const TYPE_LABEL = {
  program: 'Program dropdown',
  text: 'Text',
  email: 'Email',
  mobile: 'Mobile',
  whatsapp: 'WhatsApp',
  phoneOpt: 'Phone',
  phone: 'Phone',
  aadhaar: 'Aadhaar',
  select: 'Dropdown',
  dob: 'Date of birth',
  qualification: 'Qualification list',
  stream: 'Stream list',
  college: 'College search',
  textarea: 'Long text',
  photo: 'Photo capture / upload',
  number: 'Number',
  date: 'Date',
};

const TABS = [
  { key: 'fields', label: 'Form Fields' },
  { key: 'documents', label: 'Documents' },
  { key: 'dashboards', label: 'Dashboards' },
  { key: 'lists', label: 'Colleges, Streams & Domains' },
];

const inputCls = 'w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-500 focus:outline-none';

export function FormBuilderPage() {
  const { can } = useAuth();
  const canEdit = can('formBuilder', 'E');
  const [tab, setTab] = useState('fields');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Form Builder & Lists"
        subtitle="Edit the student registration form, required documents, dashboards and the college / stream / domain lists. Changes go live immediately for new students."
      />
      <div role="tablist" className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${tab === t.key ? 'bg-navy-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {!canEdit && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">You have view-only access to this page.</p>}
      {tab === 'fields' && <FieldsTab canEdit={canEdit} />}
      {tab === 'documents' && <DocumentsTab canEdit={canEdit} />}
      {tab === 'dashboards' && <DashboardsTab canEdit={canEdit} />}
      {tab === 'lists' && <ListsTab canEdit={canEdit} />}
    </div>
  );
}

/* ------------------------------------------------------------------ Fields */
function useEditableConfig() {
  const cfg = useRegistrationConfig();
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!cfg.loading) setDraft(mergeFormConfig({ fields: cfg.config.fields, documents: cfg.config.documents }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.loading]);

  const save = async (next) => {
    setSaving(true);
    try {
      await masterService.saveFormConfig(next);
      toast.success('Form saved — new students will see the changes now.');
      await cfg.reload();
    } catch (err) {
      toast.error(err.message || 'Could not save the form');
    } finally {
      setSaving(false);
    }
  };
  return { cfg, draft, setDraft, saving, save };
}

function FieldsTab({ canEdit }) {
  const { cfg, draft, setDraft, saving, save } = useEditableConfig();
  const [newField, setNewField] = useState({ label: '', type: 'text', options: '', required: false });

  if (cfg.loading || !draft) return <p className="text-xs text-slate-500">Loading form…</p>;

  const update = (idx, patch) => setDraft((d) => ({ ...d, fields: d.fields.map((f, i) => (i === idx ? { ...f, ...patch } : f)) }));
  const move = (idx, dir) =>
    setDraft((d) => {
      const arr = [...d.fields];
      const j = idx + dir;
      if (j < 0 || j >= arr.length) return d;
      [arr[idx], arr[j]] = [arr[j], arr[idx]];
      return { ...d, fields: arr };
    });
  const remove = (idx) => {
    if (!window.confirm('Remove this custom field from the form? (Data already collected is kept.)')) return;
    setDraft((d) => ({ ...d, fields: d.fields.filter((_, i) => i !== idx) }));
  };

  const addField = () => {
    const label = newField.label.trim();
    if (!label) return toast.error('Enter a label for the new field.');
    const key = `x_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}_${Date.now().toString(36).slice(-3)}`;
    const options = newField.type === 'select' ? newField.options.split(',').map((o) => o.trim()).filter(Boolean) : undefined;
    if (newField.type === 'select' && (!options || options.length < 2)) return toast.error('Enter at least two dropdown options, separated by commas.');
    setDraft((d) => ({
      ...d,
      fields: [...d.fields, { key, label, type: newField.type, options, required: newField.required, visible: true, core: false, width: 'half' }],
    }));
    setNewField({ label: '', type: 'text', options: '', required: false });
  };

  return (
    <div className="space-y-4">
      <Card
        title="Registration form fields"
        subtitle="Rename, reorder, hide or make fields optional. Core fields are used by the system and can be hidden but not deleted."
        headerRight={
          canEdit && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.confirm('Reset the form to the standard layout? Your custom fields will be removed from the form.') && setDraft(mergeFormConfig(null))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => save(draft)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save Form'}
              </button>
            </div>
          )
        }
      >
        <div className="space-y-2">
          {draft.fields.map((f, idx) => (
            <div key={f.key} className={`grid grid-cols-1 items-center gap-2 rounded-xl border p-3 text-xs md:grid-cols-12 ${f.visible ? 'border-slate-200' : 'border-slate-200 bg-slate-50 opacity-70'}`}>
              <div className="md:col-span-4">
                <input
                  type="text"
                  value={f.label}
                  disabled={!canEdit}
                  aria-label={`Label for ${f.key}`}
                  onChange={(e) => update(idx, { label: e.target.value })}
                  className={inputCls}
                />
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5">{f.core ? 'Core' : 'Custom'}</span>
                  <span>{TYPE_LABEL[f.type] || f.type}</span>
                </div>
              </div>
              <div className="md:col-span-3">
                {f.type === 'select' && !f.core ? (
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={(f.options || []).join(', ')}
                    onChange={(e) => update(idx, { options: e.target.value.split(',').map((o) => o.trim()).filter(Boolean) })}
                    className={inputCls}
                    aria-label="Dropdown options"
                    placeholder="Option 1, Option 2, …"
                  />
                ) : f.type === 'select' ? (
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={(f.options || []).join(', ')}
                    onChange={(e) => update(idx, { options: e.target.value.split(',').map((o) => o.trim()).filter(Boolean) })}
                    className={inputCls}
                    aria-label="Dropdown options"
                  />
                ) : (
                  <select disabled={!canEdit} value={f.width || 'half'} onChange={(e) => update(idx, { width: e.target.value })} className={inputCls} aria-label="Field width">
                    <option value="half">Half width</option>
                    <option value="full">Full width</option>
                  </select>
                )}
              </div>
              <label className="flex items-center gap-1.5 md:col-span-2">
                <input type="checkbox" disabled={!canEdit} checked={Boolean(f.required)} onChange={(e) => update(idx, { required: e.target.checked })} />
                Required
              </label>
              <div className="flex items-center justify-end gap-1 md:col-span-3">
                <button type="button" disabled={!canEdit} onClick={() => update(idx, { visible: !f.visible })} className="rounded p-1.5 text-slate-600 hover:bg-slate-100" title={f.visible ? 'Hide from form' : 'Show on form'} aria-label={f.visible ? 'Hide field' : 'Show field'}>
                  {f.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button type="button" disabled={!canEdit || idx === 0} onClick={() => move(idx, -1)} className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" disabled={!canEdit || idx === draft.fields.length - 1} onClick={() => move(idx, 1)} className="rounded p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
                  <ArrowDown className="h-4 w-4" />
                </button>
                {!f.core && canEdit && (
                  <button type="button" onClick={() => remove(idx)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50" aria-label="Remove field">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {canEdit && (
        <Card title="Add a custom field" subtitle="Custom answers are saved with the candidate (visible on the profile) and exported with reports.">
          <div className="grid grid-cols-1 gap-2 text-xs md:grid-cols-12">
            <input type="text" placeholder="Field label, e.g. Preferred batch time" value={newField.label} onChange={(e) => setNewField((n) => ({ ...n, label: e.target.value }))} className={`${inputCls} md:col-span-4`} />
            <select value={newField.type} onChange={(e) => setNewField((n) => ({ ...n, type: e.target.value }))} className={`${inputCls} md:col-span-3`} aria-label="Field type">
              {CUSTOM_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {newField.type === 'select' ? (
              <input type="text" placeholder="Options: A, B, C" value={newField.options} onChange={(e) => setNewField((n) => ({ ...n, options: e.target.value }))} className={`${inputCls} md:col-span-3`} />
            ) : (
              <div className="md:col-span-3" />
            )}
            <label className="flex items-center gap-1.5 md:col-span-1">
              <input type="checkbox" checked={newField.required} onChange={(e) => setNewField((n) => ({ ...n, required: e.target.checked }))} /> Required
            </label>
            <button type="button" onClick={addField} className="inline-flex items-center justify-center gap-1 rounded-lg bg-accent-500 px-3 py-1.5 font-semibold text-white hover:bg-accent-600 md:col-span-1">
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">After adding, remember to press <strong>Save Form</strong> above.</p>
        </Card>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Documents */
function DocumentsTab({ canEdit }) {
  const { cfg, draft, setDraft, saving, save } = useEditableConfig();
  const [label, setLabel] = useState('');
  if (cfg.loading || !draft) return <p className="text-xs text-slate-500">Loading…</p>;

  const update = (idx, patch) => setDraft((d) => ({ ...d, documents: d.documents.map((x, i) => (i === idx ? { ...x, ...patch } : x)) }));
  const add = () => {
    const l = label.trim();
    if (!l) return;
    setDraft((d) => ({ ...d, documents: [...d.documents, { key: `doc_${Date.now().toString(36)}`, label: l, category: 'Other Document', required: false }] }));
    setLabel('');
  };

  return (
    <Card
      title="Documents students must upload (step 2)"
      subtitle="Files are stored in the candidate's private Google Drive folder and linked in the Candidates sheet."
      headerRight={
        canEdit && (
          <div className="flex gap-2">
            <button type="button" onClick={() => setDraft((d) => ({ ...d, documents: DEFAULT_FORM_CONFIG.documents.map((x) => ({ ...x })) }))} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button type="button" disabled={saving} onClick={() => save(draft)} className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
              <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        )
      }
    >
      <div className="space-y-2">
        {draft.documents.map((d, idx) => (
          <div key={d.key} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3 text-xs">
            <FileUp className="h-4 w-4 text-slate-400" />
            <input type="text" value={d.label} disabled={!canEdit} onChange={(e) => update(idx, { label: e.target.value })} className={`${inputCls} max-w-xs`} aria-label="Document name" />
            <label className="flex items-center gap-1.5">
              <input type="checkbox" disabled={!canEdit} checked={Boolean(d.required)} onChange={(e) => update(idx, { required: e.target.checked })} /> Required
            </label>
            {canEdit && (
              <button type="button" onClick={() => setDraft((x) => ({ ...x, documents: x.documents.filter((_, i) => i !== idx) }))} className="ml-auto rounded p-1.5 text-rose-600 hover:bg-rose-50" aria-label="Remove document">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        {draft.documents.length === 0 && <p className="text-xs text-slate-500">No documents required — students go straight to the test.</p>}
      </div>
      {canEdit && (
        <div className="mt-4 flex gap-2 text-xs">
          <input type="text" placeholder="Add another document, e.g. 12th marks card" value={label} onChange={(e) => setLabel(e.target.value)} className={`${inputCls} max-w-sm`} />
          <button type="button" onClick={add} className="inline-flex items-center gap-1 rounded-lg bg-accent-500 px-3 py-1.5 font-semibold text-white">
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      )}
    </Card>
  );
}

/* --------------------------------------------------------------- Dashboards */
function DashboardsTab({ canEdit }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fresh, setFresh] = useState({ DashboardCode: '', DashboardName: '', FullFlow: false });

  const load = () =>
    masterService
      .getDashboards()
      .then((d) => setRows(d || []))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  useEffect(() => {
    load();
  }, []);

  const saveRow = async (row) => {
    try {
      await masterService.saveDashboard(row);
      toast.success(`${row.DashboardCode} saved`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const patch = (code, p) => setRows((r) => r.map((x) => (x.DashboardCode === code ? { ...x, ...p } : x)));

  return (
    <Card
      title="Dashboards (program families)"
      subtitle="“Full flow” dashboards use the complete lifecycle: Enquiry → Documents → Test → Application Fee → Counselling → Follow-up → L1/L2 → Offer → Program Fee → Joining → Training. Others use the short flow."
    >
      {loading ? (
        <p className="text-xs text-slate-500">Loading…</p>
      ) : (
        <div className="space-y-2">
          {rows.map((d) => (
            <div key={d.DashboardCode} className="grid grid-cols-1 items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs md:grid-cols-12">
              <span className="font-mono font-bold text-navy-700 md:col-span-2">{d.DashboardCode}</span>
              <input type="text" value={d.DashboardName} disabled={!canEdit} onChange={(e) => patch(d.DashboardCode, { DashboardName: e.target.value })} className={`${inputCls} md:col-span-5`} aria-label="Dashboard name" />
              <label className="flex items-center gap-1.5 md:col-span-2">
                <input type="checkbox" disabled={!canEdit} checked={Boolean(d.FullFlow)} onChange={(e) => patch(d.DashboardCode, { FullFlow: e.target.checked })} /> Full flow
              </label>
              <label className="flex items-center gap-1.5 md:col-span-1">
                <input type="checkbox" disabled={!canEdit} checked={d.Active !== false} onChange={(e) => patch(d.DashboardCode, { Active: e.target.checked })} /> Active
              </label>
              {canEdit && (
                <button type="button" onClick={() => saveRow(d)} className="rounded-lg bg-navy-700 px-3 py-1.5 font-semibold text-white md:col-span-2">
                  Save
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {canEdit && (
        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 text-xs md:grid-cols-12">
          <input type="text" placeholder="Code e.g. XYZ-08" value={fresh.DashboardCode} onChange={(e) => setFresh((f) => ({ ...f, DashboardCode: e.target.value.toUpperCase() }))} className={`${inputCls} font-mono md:col-span-2`} />
          <input type="text" placeholder="New dashboard name" value={fresh.DashboardName} onChange={(e) => setFresh((f) => ({ ...f, DashboardName: e.target.value }))} className={`${inputCls} md:col-span-5`} />
          <label className="flex items-center gap-1.5 md:col-span-2">
            <input type="checkbox" checked={fresh.FullFlow} onChange={(e) => setFresh((f) => ({ ...f, FullFlow: e.target.checked }))} /> Full flow
          </label>
          <button
            type="button"
            onClick={async () => {
              if (!fresh.DashboardCode.trim() || !fresh.DashboardName.trim()) return toast.error('Code and name are required.');
              await saveRow({ ...fresh, Active: true });
              setFresh({ DashboardCode: '', DashboardName: '', FullFlow: false });
            }}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-accent-500 px-3 py-1.5 font-semibold text-white md:col-span-3"
          >
            <Plus className="h-4 w-4" /> Add Dashboard
          </button>
        </div>
      )}
    </Card>
  );
}

/* --------------------------------------------------------------------- Lists */
function ListsTab({ canEdit }) {
  const { can } = useAuth();
  const cfg = useRegistrationConfig();
  const [list, setList] = useState('Colleges');
  const [dash, setDash] = useState('APTM-02');
  const [search, setSearch] = useState('');
  const [single, setSingle] = useState('');
  const [bulk, setBulk] = useState('');
  const [busy, setBusy] = useState(false);

  const items = useMemo(() => {
    if (list === 'Colleges') return cfg.colleges.map((v) => ({ Value: v, Extra: '' }));
    if (list === 'Streams') return cfg.streams.map((v) => ({ Value: v, Extra: '' }));
    return cfg.domains.filter((d) => d.DashboardCode === dash).map((d) => ({ Value: d.Value, Extra: d.DashboardCode }));
  }, [cfg, list, dash]);

  const filtered = items.filter((i) => i.Value.toLowerCase().includes(search.toLowerCase())).slice(0, 200);
  const extra = list === 'Domains' ? dash : '';

  const add = async (values) => {
    setBusy(true);
    try {
      const res = await masterService.saveMasterListItem({ ListName: list, Values: values, Extra: extra });
      toast.success(`${res.added} added${res.skipped ? `, ${res.skipped} already existed` : ''}`);
      setSingle('');
      setBulk('');
      await cfg.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const del = async (item) => {
    if (!window.confirm(`Remove “${item.Value}” from the ${list} list?`)) return;
    try {
      await masterService.deleteMasterListItem({ ListName: list, Value: item.Value, Extra: item.Extra });
      await cfg.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    // one value per line, or the first column of a CSV
    const values = text
      .replace(/^﻿/, '')
      .split(/\r?\n/)
      .map((l) => l.split(',')[0].replace(/^"|"$/g, '').trim())
      .filter(Boolean);
    setBulk(values.join('\n'));
    e.target.value = '';
    toast(`${values.length} rows loaded — press “Import” to add them.`, { icon: '📄' });
  };

  return (
    <Card title="Dropdown lists" subtitle="These lists feed the student form: college search, stream / subject, and preferred domain.">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
        {['Colleges', 'Streams', 'Domains'].map((l) => (
          <button key={l} type="button" onClick={() => { setList(l); setSearch(''); }} className={`rounded-lg px-3.5 py-1.5 font-semibold ${list === l ? 'bg-navy-700 text-white' : 'border border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
            {l === 'Streams' ? 'Streams / Subjects' : l}
          </button>
        ))}
        {list === 'Domains' && (
          <select value={dash} onChange={(e) => setDash(e.target.value)} className={`${inputCls} max-w-xs`} aria-label="Dashboard">
            {cfg.dashboards.map((d) => (
              <option key={d.DashboardCode} value={d.DashboardCode}>
                {d.DashboardCode} · {d.DashboardName}
              </option>
            ))}
          </select>
        )}
        <span className="ml-auto text-slate-500">{items.length} items</span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <input type="search" placeholder={`Search ${list.toLowerCase()}…`} value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputCls} mb-2`} />
          <div className="max-h-96 divide-y divide-slate-100 overflow-auto rounded-xl border border-slate-200">
            {filtered.map((i) => (
              <div key={`${i.Value}|${i.Extra}`} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                <span className="text-slate-800">{i.Value}</span>
                {can('formBuilder', 'D') && (
                  <button type="button" onClick={() => del(i)} className="rounded p-1 text-rose-600 hover:bg-rose-50" aria-label={`Remove ${i.Value}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
            {filtered.length === 0 && <p className="p-4 text-center text-xs text-slate-500">Nothing found.</p>}
          </div>
        </div>

        {canEdit && (
          <div className="space-y-4 lg:col-span-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Add one item</label>
              <div className="flex gap-2">
                <input type="text" value={single} onChange={(e) => setSingle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && single.trim() && add([single])} className={inputCls} placeholder={list === 'Colleges' ? 'College / University name' : 'Name'} />
                <button type="button" disabled={busy || !single.trim()} onClick={() => add([single])} className="rounded-lg bg-accent-500 px-3 text-xs font-semibold text-white disabled:opacity-50">
                  Add
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Bulk import (one per line, or a CSV file)</label>
              <textarea rows={6} value={bulk} onChange={(e) => setBulk(e.target.value)} className="w-full rounded-lg border border-slate-300 p-2 text-xs" placeholder={'Paste many names here…'} />
              <div className="mt-2 flex items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  Choose CSV / TXT
                  <input type="file" accept=".csv,.txt,text/csv,text/plain" className="hidden" onChange={onFile} />
                </label>
                <button
                  type="button"
                  disabled={busy || !bulk.trim()}
                  onClick={() => add(bulk.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))}
                  className="rounded-lg bg-navy-700 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {busy ? 'Importing…' : 'Import'}
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Duplicates are skipped automatically. Students can always pick “Others” and type their own value.</p>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
