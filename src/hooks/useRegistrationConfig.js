import { useCallback, useEffect, useState } from 'react';
import { callApi } from '../services/apiClient';
import {
  DEFAULT_DASHBOARDS,
  DEFAULT_DOMAINS,
  DEFAULT_STREAMS,
  DEFAULT_COLLEGES,
  DEFAULT_FORM_CONFIG,
} from '../config/seedData';

/**
 * Loads everything the student form / admin Form Builder needs:
 *  - form definition (fields + required documents)  -> falls back to built-in defaults
 *  - dashboards, programs, colleges, streams, domains
 * All calls are public (no login needed) so the student portal can use it.
 */
export function mergeFormConfig(saved) {
  const defaults = DEFAULT_FORM_CONFIG;
  if (!saved || !Array.isArray(saved.fields) || saved.fields.length === 0) {
    return { fields: defaults.fields.map((f) => ({ ...f })), documents: defaults.documents.map((d) => ({ ...d })) };
  }
  // Core fields that exist in defaults but are missing from an older saved config are appended (never lost)
  const savedKeys = new Set(saved.fields.map((f) => f.key));
  const missingCore = defaults.fields.filter((f) => !savedKeys.has(f.key)).map((f) => ({ ...f, visible: false }));
  return {
    fields: [...saved.fields, ...missingCore],
    documents: Array.isArray(saved.documents) ? saved.documents : defaults.documents.map((d) => ({ ...d })),
  };
}

export function useRegistrationConfig() {
  const [state, setState] = useState({
    loading: true,
    error: null,
    config: mergeFormConfig(null),
    dashboards: DEFAULT_DASHBOARDS,
    programs: [],
    colleges: DEFAULT_COLLEGES,
    streams: DEFAULT_STREAMS,
    domains: DEFAULT_DOMAINS,
  });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const [programs, dashboards, formCfg, lists] = await Promise.all([
        callApi('getPrograms').catch(() => []),
        callApi('getDashboards').catch(() => null),
        callApi('getFormConfig').catch(() => null),
        callApi('getMasterLists').catch(() => null),
      ]);
      setState({
        loading: false,
        error: null,
        config: mergeFormConfig(formCfg),
        dashboards: dashboards && dashboards.length ? dashboards : DEFAULT_DASHBOARDS,
        programs: programs || [],
        colleges: lists?.colleges?.length ? lists.colleges : DEFAULT_COLLEGES,
        streams: lists?.streams?.length ? lists.streams : DEFAULT_STREAMS,
        domains: lists?.domains?.length ? lists.domains : DEFAULT_DOMAINS,
      });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
