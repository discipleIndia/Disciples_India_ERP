import { callApi } from './apiClient';
import { createIdempotencyKey } from '../utils/helpers';

export const counsellingService = {
  list: (params = {}) => callApi('getCounselling', params),
  create: (payload) =>
    callApi('createCounselling', { ...payload, idempotencyKey: createIdempotencyKey('CNS') }),
};
