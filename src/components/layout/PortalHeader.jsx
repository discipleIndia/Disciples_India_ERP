import React from 'react';
import { Link } from 'react-router-dom';
import { appConfig } from '../../config/appConfig';

/** Shared public header: contact strip, logos left, organisation name centred, action button right. */
export function PortalHeader({ tagline, notice, to, label, shortLabel, icon: Icon }) {
  return (
    <>
      <div className="hidden bg-[#082147] text-[11px] text-slate-200 sm:block">
        <div className="flex items-center justify-between px-6 py-1.5">
          <span className="font-medium text-amber-300">{notice}</span>
          <span className="flex items-center gap-4">
            <a href={`mailto:${appConfig.EMAIL}`} className="hover:text-amber-300">{appConfig.EMAIL}</a>
            <a href={`tel:${appConfig.PHONES[0]}`} className="font-semibold hover:text-amber-300">{appConfig.PHONES[0]}</a>
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-20 border-b-2 border-amber-400/80 bg-white/95 shadow-xs backdrop-blur-xs">
        <div className="relative flex items-center justify-between gap-3 px-3 py-2 sm:px-6 sm:py-3">
          <div className="flex shrink-0 items-center gap-3 pl-3 sm:gap-6 sm:pl-14">
            <a href={appConfig.WEBSITE} target="_blank" rel="noopener noreferrer" title="Visit www.disciplesindia.com" className="shrink-0">
              <img src={appConfig.LOGO} alt="Disciples Corporate School Seal" className="h-12 w-12 shrink-0 object-contain sm:h-24 sm:w-24" />
            </a>
            <a href={appConfig.WEBSITE} target="_blank" rel="noopener noreferrer" title="Visit www.disciplesindia.com" className="shrink-0">
              <img src={appConfig.LOGO_EMBLEM} alt="Disciples India Logo" className="h-11 w-11 shrink-0 rounded-xl object-contain shadow-xs sm:h-20 sm:w-20" />
            </a>
          </div>
          <div className="pointer-events-none min-w-0 flex-1 text-center sm:absolute sm:inset-x-0 sm:mx-auto sm:max-w-xl sm:flex-none sm:px-2">
            <div className="truncate text-sm font-extrabold tracking-tight text-[#082147] sm:text-2xl">{appConfig.ORGANIZATION_NAME}</div>
            <div className="hidden text-xs font-medium text-slate-600 sm:block">{appConfig.ORGANIZATION_SUBTITLE}</div>
            <div className="mt-0.5 truncate text-[10px] font-semibold text-accent-600 sm:text-[11px]">{tagline}</div>
          </div>
          <Link
            to={to}
            title={label}
            aria-label={label}
            className="relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#082147] px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-navy-800 sm:px-4"
          >
            {Icon && <Icon className="h-4 w-4 text-amber-400 sm:h-3.5 sm:w-3.5" />}
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{shortLabel || label}</span>
          </Link>
        </div>
      </header>
    </>
  );
}
