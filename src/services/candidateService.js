import { callApi } from './apiClient';
import { createIdempotencyKey } from '../utils/helpers';

export const candidateService = {
  list: (filters = {}) => callApi('getCandidates', filters),
  getById: (candidateId) => callApi('getCandidateById', { candidateId }),
  checkDuplicate: (payload) => callApi('checkDuplicateCandidate', payload),
  create: (payload, idempotencyKey = createIdempotencyKey('CAND')) =>
    callApi('createCandidate', { ...payload, idempotencyKey }),
  update: (payload) => callApi('updateCandidate', payload),
  remove: (candidateId, reason = '') => callApi('deleteCandidate', { CandidateID: candidateId, reason }),
  getActivityLogs: (candidateId = '') => callApi('getActivityLogs', { candidateId }),
};
