import React, { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Loader2, Utensils } from 'lucide-react';
import toast from 'react-hot-toast';
import { callApi } from '../../services/apiClient';
import { LUNCH_BREAK, slotRangeLabel } from '../../utils/slots';

const fmtDay = (ymd) => {
  const d = new Date(`${ymd}T12:00:00`);
  return {
    wd: d.toLocaleDateString('en-IN', { weekday: 'short' }),
    dm: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    long: d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  };
};

/** Time buttons for one day. The 1 PM - 2 PM lunch break is shown between the morning and afternoon slots but cannot be booked. */
function SlotGrid({ slots, selected, onPick, cols }) {
  const firstAfternoon = slots.findIndex((x) => x.time >= LUNCH_BREAK.end);
  const items = slots.map((x) => ({ ...x }));
  if (firstAfternoon > 0) items.splice(firstAfternoon, 0, { lunch: true, time: 'lunch' });
  return (
    <div className={`mt-3 grid grid-cols-2 gap-2 ${cols}`}>
      {items.map((sl) =>
        sl.lunch ? (
          <div
            key="lunch"
            className="inline-flex cursor-not-allowed items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-2 py-2 text-[11px] font-semibold text-slate-400"
            title="Lunch break - no booking"
          >
            <Utensils className="h-3 w-3" /> {LUNCH_BREAK.label} · Lunch break
          </div>
        ) : (
          <button
            key={sl.time}
            type="button"
            disabled={!sl.available}
            onClick={() => onPick(sl.time)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
              selected === sl.time
                ? 'border-accent-500 bg-accent-500 text-white shadow-sm'
                : sl.available
                ? 'border-slate-200 bg-white text-slate-800 hover:border-accent-500 hover:text-accent-600'
                : 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through'
            }`}
          >
            <Clock className="h-3 w-3" />
            {slotRangeLabel(sl.time, sl.end)}
          </button>
        )
      )}
    </div>
  );
}

/** Reusable picker: date chips + time grid. `params` = { ProgramCode } (before registration) or { CandidateID }. */
export function SlotPicker({ params, value, onChange, onLoaded, reloadKey = 0 }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState(value?.date || '');
  const key = `${params.CandidateID || ''}|${params.ProgramCode || ''}|${params.CounsellorID || ''}|${reloadKey}`;

  const load = () => {
    setError('');
    setData(null);
    callApi('getSlotAvailability', params)
      .then((res) => {
        setData(res);
        onLoaded?.(res);
        setDay((d) => (res.days?.some((x) => x.date === d) ? d : res.days?.[0]?.date || ''));
      })
      .catch((e) => setError(e.message || 'Could not load slots'));
  };

  useEffect(() => {
    if (params.CandidateID || params.ProgramCode) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const slots = data?.days?.find((d) => d.date === day)?.slots || [];

  return (
    <div>
      {error && (
        <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
          {error} <button type="button" onClick={load} className="font-semibold underline">Retry</button>
        </div>
      )}
      {!data && !error && (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading time slots…
        </div>
      )}
      {data && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Choose date">
            {data.days.map((d) => {
              const f = fmtDay(d.date);
              const active = d.date === day;
              return (
                <button
                  key={d.date}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setDay(d.date);
                    onChange({ date: d.date, time: '' });
                  }}
                  className={`min-w-[74px] shrink-0 rounded-xl border px-3 py-2 text-center transition ${
                    active ? 'border-navy-700 bg-navy-700 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-navy-300'
                  }`}
                >
                  <div className="text-[10px] font-semibold uppercase opacity-80">{f.wd}</div>
                  <div className="text-sm font-bold">{f.dm}</div>
                  <div className={`text-[10px] ${active ? 'text-amber-300' : 'text-emerald-600'}`}>{d.slots.length} slots</div>
                </button>
              );
            })}
          </div>
          <SlotGrid slots={slots} selected={value?.date === day ? value?.time : ''} onPick={(t) => onChange({ date: day, time: t })} cols="sm:grid-cols-3" />
        </>
      )}
    </div>
  );
}

/** Counselling slot picker: one-hour slots 10 AM – 1 PM and 2 PM – 5 PM, 6 PM – 8 PM; lunch break 1–2 PM is not bookable. */
export function SlotBooking({ candidate, booked, onBooked }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setError('');
    callApi('getSlotAvailability', { CandidateID: candidate.CandidateID })
      .then((res) => {
        setData(res);
        if (res.SlotDate && res.SlotTime) onBooked({ SlotDate: res.SlotDate, SlotTime: res.SlotTime, CounsellorName: res.counsellorName });
        else setDay((d) => d || res.days?.[0]?.date || '');
      })
      .catch((e) => setError(e.message || 'Could not load slots'));
  };

  useEffect(() => {
    if (!booked) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (booked) {
    const f = fmtDay(booked.SlotDate);
    return (
      <div className="mx-auto mt-5 max-w-md rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left">
        <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
          <CheckCircle2 className="h-5 w-5" /> Counselling slot confirmed
        </div>
        <div className="mt-2 text-sm text-slate-800">
          <div className="font-semibold">{f.long}</div>
          <div className="font-mono text-lg font-bold text-navy-900">{slotRangeLabel(booked.SlotTime)}</div>
          {booked.CounsellorName && <div className="mt-1 text-xs text-slate-600">with {booked.CounsellorName}</div>}
        </div>
        <p className="mt-2 text-[11px] text-slate-600">A confirmation e-mail with your score and slot has been sent to you and your counsellor.</p>
      </div>
    );
  }

  const slots = data?.days?.find((d) => d.date === day)?.slots || [];

  const confirm = async () => {
    if (!day || !time) return toast.error('Please choose a date and a time slot.');
    setSaving(true);
    try {
      const res = await callApi('bookCounsellingSlot', { CandidateID: candidate.CandidateID, SlotDate: day, SlotTime: time });
      toast.success('Counselling slot booked');
      onBooked({ ...res, CounsellorName: res.CounsellorName || data?.counsellorName });
    } catch (e) {
      toast.error(e.message || 'Could not book the slot');
      setTime('');
      load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto mt-5 max-w-xl rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs">
      <div className="flex items-center gap-2">
        <CalendarCheck className="h-5 w-5 text-accent-500" />
        <h3 className="text-sm font-bold text-navy-900">Book your counselling slot</h3>
      </div>
      <p className="mt-1 text-[11px] text-slate-600">
        One-hour slots, <strong>10 AM – 5 PM</strong> and <strong>6 PM – 8 PM</strong> <span className="inline-flex items-center gap-1 text-slate-500"><Utensils className="h-3 w-3" /> lunch break 1:00 – 2:00 PM (no booking)</span>. Sundays closed.
      </p>

      {error && (
        <div className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
          {error}{' '}
          <button type="button" onClick={load} className="font-semibold underline">Retry</button>
        </div>
      )}
      {!data && !error && (
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading time slots…
        </div>
      )}

      {data && (
        <>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Choose date">
            {data.days.map((d) => {
              const f = fmtDay(d.date);
              const active = d.date === day;
              return (
                <button
                  key={d.date}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setDay(d.date);
                    setTime('');
                  }}
                  className={`min-w-[74px] shrink-0 rounded-xl border px-3 py-2 text-center transition ${
                    active ? 'border-navy-700 bg-navy-700 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-navy-300'
                  }`}
                >
                  <div className="text-[10px] font-semibold uppercase opacity-80">{f.wd}</div>
                  <div className="text-sm font-bold">{f.dm}</div>
                  <div className={`text-[10px] ${active ? 'text-amber-300' : 'text-emerald-600'}`}>{d.slots.length} slots</div>
                </button>
              );
            })}
          </div>

          <SlotGrid slots={slots} selected={time} onPick={setTime} cols="sm:grid-cols-3" />

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="text-[11px] text-slate-600">
              {time ? (
                <>
                  Selected: <strong>{fmtDay(day).long}</strong> at <strong>{slotRangeLabel(time)}</strong>
                </>
              ) : (
                'Pick a date and a time.'
              )}
              {data.counsellorName && <div className="text-slate-500">Counsellor: {data.counsellorName}</div>}
            </div>
            <button
              type="button"
              disabled={!time || saving}
              onClick={confirm}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent-500 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-accent-600 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />}
              {saving ? 'Booking…' : 'Confirm Slot'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
