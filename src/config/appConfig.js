import sealLogo from '../assets/dcs-seal.png';
import emblemLogo from '../assets/disciples-india-logo.png';
import wordmarkLogo from '../assets/dcs-wordmark.png';

/**
 * appConfig.js
 * Central configuration file for HTD Candidate Management ERP / CRM (Version 1).
 *
 * PORTABILITY (BR-21 / NFR-09 / Section 3.3):
 * All deployment-specific Google account and organization settings reside ONLY here.
 * To re-deploy to another Google account, update the three Google constants below
 * and re-deploy the Google Apps Script Web App.
 */

export const appConfig = {
  APP_NAME: 'HTD Candidate ERP & CRM',
  VERSION: '1.0.0',
  ORGANIZATION_NAME: 'Disciples Corporate School',
  ORGANIZATION_SUBTITLE: 'A Unit of Disciples India Educational Resources Pvt Ltd.',
  LOGO: sealLogo,
  LOGO_EMBLEM: emblemLogo,
  LOGO_WORDMARK: wordmarkLogo,
  WEBSITE: 'https://www.disciplesindia.com',
  WEBSITE_LABEL: 'www.disciplesindia.com',
  PHONES: ['9986299159', '9964902444', '9964903444'],
  ADDRESS: "#3444, 'Karma Koushalya Bhavan', Service Road, Opp. Attiguppe Metro Station, 2nd Stage Vijaynagar, Bengaluru - 560040.",
  EMAIL: 'admissions@disciplesindia.com',
  ADMIN_EMAIL: 'admin@disciplesindia.com',

  // Google Workspace integration settings (replace placeholders for Live mode)
  GOOGLE_SHEET_ID: 'CONFIGURE_YOUR_SHEET_ID',
  GOOGLE_DRIVE_FOLDER_ID: 'CONFIGURE_YOUR_DRIVE_FOLDER_ID',
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbyOxJyQLwNabD5ry4zrnVvxMdBsByl246-X08LRZROKzP7OUY73Wb6RGsIM45fpZaRYfQ/exec',

  // Locale & operational defaults
  DEFAULT_COUNTRY_CODE: '+91',
  DATE_FORMAT: 'DD/MM/YYYY',
  TIME_ZONE: 'Asia/Kolkata',
  REQUEST_TIMEOUT_MS: 30000,
  MAX_UPLOAD_SIZE_MB: 5,
  ALLOWED_FILE_TYPES: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
};

export function isAppsScriptConfigured() {
  return (
    Boolean(appConfig.APPS_SCRIPT_URL) &&
    appConfig.APPS_SCRIPT_URL !== 'CONFIGURE_YOUR_APPS_SCRIPT_URL' &&
    appConfig.APPS_SCRIPT_URL.startsWith('https://')
  );
}
