import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, ClipboardCheck, UserPlus, Users } from 'lucide-react';
import { Card } from '../common/UIPrimitives';
import { slotRangeLabel } from '../../utils/slots';

/** "How many candidates are coming today?" Numbers come ready-made from the dashboard call (no extra request). */
export function TodaysCounselling({ today }) {
  const visits = today?.visits || [];
  const stats = { registered: today?.registered || 0, tested: today?.tested || 0, upcoming: today?.upcoming || 0, slotsToday: visits };
  const rows = today || null;

  const tiles = [
    { label: 'Registered today', value: stats.registered, icon: UserPlus, tone: 'bg-sky-50 text-sky-700' },
    { label: 'Tests completed today', value: stats.tested, icon: ClipboardCheck, tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'Coming for counselling today', value: stats.slotsToday.length, icon: Users, tone: 'bg-amber-50 text-amber-700' },
    { label: 'Booked for upcoming days', value: stats.upcoming, icon: CalendarCheck, tone: 'bg-indigo-50 text-indigo-700' },
  ];

  return (
    <Card title="Today's Counselling Visits" subtitle="Registrations, test completions and booked slots (one-hour slots, lunch 1–2 PM)">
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
                  <td className="py-2 pr-3 font-mono font-semibold text-navy-800">{slotRangeLabel(c.SlotTime)}</td>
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
