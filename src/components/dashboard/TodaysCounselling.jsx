import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, ClipboardCheck, UserPlus, Users } from 'lucide-react';
import { candidateService } from '../../services/candidateService';
import { Card } from '../common/UIPrimitives';
import { slotLabel, ymd } from '../../utils/slots';

const sameDay = (iso, today) => String(iso || '').slice(0, 10) === today;

/** "How many candidates are coming today?" — registrations, tests and booked counselling slots at a glance. */
export function TodaysCounselling() {
  const [rows, setRows] = useState(null);
  const today = ymd(new Date());

  useEffect(() => {
    let alive = true;
    candidateService
      .list({ pageSize: 5000 })
      .then((res) => alive && setRows(Array.isArray(res) ? res : res?.items || []))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    const list = rows || [];
    const slotsToday = list.filter((c) => c.SlotDate === today).sort((a, b) => String(a.SlotTime).localeCompare(String(b.SlotTime)));
    const upcoming = list.filter((c) => c.SlotDate && c.SlotDate > today);
    return {
      registered: list.filter((c) => sameDay(c.EnquiryDate, today) || sameDay(c.CreatedAt, today)).length,
      tested: list.filter((c) => c.TestScore !== undefined && c.TestScore !== '' && (sameDay(c.UpdatedAt, today) || sameDay(c.CreatedAt, today))).length,
      slotsToday,
      upcoming: upcoming.length,
    };
  }, [rows, today]);

  const tiles = [
    { label: 'Registered today', value: stats.registered, icon: UserPlus, tone: 'bg-sky-50 text-sky-700' },
    { label: 'Tests completed today', value: stats.tested, icon: ClipboardCheck, tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'Coming for counselling today', value: stats.slotsToday.length, icon: Users, tone: 'bg-amber-50 text-amber-700' },
    { label: 'Booked for upcoming days', value: stats.upcoming, icon: CalendarCheck, tone: 'bg-indigo-50 text-indigo-700' },
  ];

  return (
    <Card title="Today's Counselling Visits" subtitle="Registrations, test completions and booked slots (10 AM – 4 PM, lunch 1–2 PM)">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:shadow-sm">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${t.tone}`}>
              <t.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-2xl leading-none font-bold text-navy-900">{rows ? t.value : '…'}</div>
              <div className="mt-1 text-[11px] text-slate-500">{t.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto">
        {rows && stats.slotsToday.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">No counselling slots booked for today.</p>
        ) : (
          <table className="min-w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[11px] tracking-wide text-slate-500 uppercase">
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">Candidate</th>
                <th className="py-2 pr-3">Program</th>
                <th className="py-2 pr-3">Counsellor</th>
                <th className="py-2 pr-3 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.slotsToday.map((c) => (
                <tr key={c.CandidateID} className="hover:bg-slate-50">
                  <td className="py-2 pr-3 font-mono font-semibold text-navy-800">{slotLabel(c.SlotTime)}</td>
                  <td className="py-2 pr-3">
                    <Link to={`/candidates/${c.CandidateID}`} className="font-semibold text-navy-700 hover:underline">
                      {c.Name}
                    </Link>
                    <div className="text-[11px] text-slate-400">{c.CandidateID} · {c.Mobile}</div>
                  </td>
                  <td className="py-2 pr-3">{c.ProgramInterested}</td>
                  <td className="py-2 pr-3">{c.CounsellorName || '—'}</td>
                  <td className="py-2 pr-3 text-right font-semibold">{c.TestScore !== '' && c.TestScore !== undefined ? `${c.TestScore}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}
