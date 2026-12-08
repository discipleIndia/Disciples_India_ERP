import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Card } from '../common/UIPrimitives';

const PALETTE = ['#152e53', '#f97316', '#0ea5e9', '#10b981', '#8b5cf6', '#ef4444'];

function ChartPlaceholder({ empty }) {
  if (!empty) return null;
  return <div className="flex h-56 items-center justify-center text-xs text-slate-400">No data recorded yet</div>;
}

export function DashboardCharts({ charts }) {
  if (!charts) return null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* 1. Monthly Enquiries */}
      <Card title="Monthly Enquiries" subtitle="New candidate registrations by month">
        {!charts.monthlyEnquiries?.length ? (
          <ChartPlaceholder empty />
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyEnquiries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="enquiries" stroke="#152e53" strokeWidth={2.5} dot={{ r: 4, fill: '#f97316' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 2. Conversion Funnel */}
      <Card title="Pipeline Conversion Funnel" subtitle="Candidates across the 11 pipeline stages">
        {!charts.conversionFunnel?.length ? (
          <ChartPlaceholder empty />
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.conversionFunnel}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="stage" tickFormatter={(v) => (v === 'Assessment' ? 'Employability Test' : v)} tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={48} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1e3f6e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 3. Program-wise Distribution */}
      <Card title="Program-wise Enrolments" subtitle="Candidates grouped by program">
        {!charts.programWise?.length ? (
          <ChartPlaceholder empty />
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.programWise} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#f97316" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 4. Bank Partner Allocation & Deployment */}
      <Card title="Bank-wise Allocation & Deployment" subtitle="Allocated vs deployed candidates per partner">
        {!charts.bankWise?.length ? (
          <ChartPlaceholder empty />
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.bankWise}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bank" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="allocated" name="Allocated" fill="#1e3f6e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="deployed" name="Deployed" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 5. Assessment Pass / Fail */}
      <Card title="Employability Test Pass / Fail" subtitle="Attempt evaluation outcomes">
        {!charts.assessmentPassFail?.some((x) => x.value > 0) ? (
          <ChartPlaceholder empty />
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.assessmentPassFail} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {charts.assessmentPassFail.map((_, idx) => (
                    <Cell key={idx} fill={['#10b981', '#ef4444', '#f59e0b'][idx % 3]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 6. Counsellor Performance */}
      <Card title="Counsellor Performance" subtitle="Assigned candidates vs joined/deployed">
        {!charts.counsellorPerformance?.length ? (
          <ChartPlaceholder empty />
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.counsellorPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="counsellor" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="total" name="Assigned" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="joined" name="Joined / Completed" fill="#152e53" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 7. Training Completion Breakdown */}
      <Card title="4-Month Training Status" subtitle="Candidate training lifecycle status">
        {!charts.trainingCompletion?.length ? (
          <ChartPlaceholder empty />
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.trainingCompletion}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#28528a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 8. Overall Status Distribution */}
      <Card title="Overall Candidate Status Distribution" subtitle="Pending, Ongoing, Completed, On Hold, Rejected">
        {!charts.statusDistribution?.length ? (
          <ChartPlaceholder empty />
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.statusDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={80} label>
                  {charts.statusDistribution.map((_, idx) => (
                    <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
