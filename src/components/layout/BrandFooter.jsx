import React from 'react';
import { Globe, MapPin, Phone } from 'lucide-react';
import { appConfig } from '../../config/appConfig';

export function BrandFooter({ compact = false }) {
  return (
    <footer className="border-t-4 border-amber-400 bg-[#082147] text-white">
      <div className={`px-4 sm:px-8 ${compact ? 'py-4' : 'py-5'}`}>
        <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[1fr_auto_1fr]">
          {/* Left: Address matching official Disciples Corporate School banner */}
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#082147] shadow-xs">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-wide text-amber-300 uppercase">
                {appConfig.ORGANIZATION_NAME}
              </div>
              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-slate-200">
                {appConfig.ADDRESS}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {appConfig.ORGANIZATION_SUBTITLE}
              </p>
            </div>
          </div>

          {/* Center: powered by */}
          <div className="order-last text-center md:order-none">
            <div className="text-[10px] tracking-widest text-slate-400 uppercase">Powered by</div>
            <div className="text-sm font-extrabold tracking-wide text-amber-300">Digital Disciples</div>
          </div>

          {/* Right: Website link & clickable contact numbers */}
          <div className="space-y-2 text-xs md:justify-self-end">
            <a
              href={appConfig.WEBSITE}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 text-slate-100 transition hover:text-amber-300"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#082147]">
                <Globe className="h-4 w-4" />
              </span>
              <span className="font-medium tracking-wide">{appConfig.WEBSITE_LABEL}</span>
            </a>

            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#082147]">
                <Phone className="h-4 w-4" />
              </span>
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 font-bold tracking-wide text-amber-300">
                {appConfig.PHONES.map((phone, idx) => (
                  <React.Fragment key={phone}>
                    {idx > 0 && <span className="text-slate-400">/</span>}
                    <a href={`tel:${phone}`} className="transition hover:text-white hover:underline">
                      {phone}
                    </a>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 bg-[#061a38]">
        <div className="flex flex-col items-center justify-between gap-1 px-4 py-2 text-[11px] text-slate-400 sm:flex-row sm:px-8">
          <span>© {new Date().getFullYear()} {appConfig.ORGANIZATION_NAME}. All rights reserved.</span>
          <span>Your personal data is used only for admission &amp; counselling purposes.</span>
        </div>
      </div>
    </footer>
  );
}
