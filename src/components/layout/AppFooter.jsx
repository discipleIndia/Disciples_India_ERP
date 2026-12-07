import React from 'react';
import { Globe, Mail, Phone, ShieldCheck } from 'lucide-react';
import { appConfig } from '../../config/appConfig';

/** Slim professional footer for the admin / staff workspace. */
export function AppFooter() {
  return (
    <footer className="no-print border-t border-slate-200 bg-white">
      <div className="flex flex-col gap-2 px-4 py-3 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-navy-800">{appConfig.ORGANIZATION_NAME}</span>
          <span className="hidden text-slate-300 sm:inline">|</span>
          <span>HTD Candidate ERP · v1.1</span>
          <span className="inline-flex items-center gap-1 text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Role-based secure access
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <a href={appConfig.WEBSITE} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-accent-600">
            <Globe className="h-3.5 w-3.5" /> {appConfig.WEBSITE_LABEL}
          </a>
          <a href={`mailto:${appConfig.EMAIL}`} className="inline-flex items-center gap-1 hover:text-accent-600">
            <Mail className="h-3.5 w-3.5" /> {appConfig.EMAIL}
          </a>
          <a href={`tel:${appConfig.PHONES[0]}`} className="inline-flex items-center gap-1 hover:text-accent-600">
            <Phone className="h-3.5 w-3.5" /> {appConfig.PHONES[0]}
          </a>
          <span>© {new Date().getFullYear()} All rights reserved</span>
        </div>
      </div>
    </footer>
  );
}
