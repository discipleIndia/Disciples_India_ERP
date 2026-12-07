import { callApi } from './apiClient';
import { createIdempotencyKey } from '../utils/helpers';

export const followUpService = {
  list: (params = {}) => callApi('getFollowUps', params),
  create: (payload) =>
    callApi('createFollowUp', { ...payload, idempotencyKey: createIdempotencyKey('FUP') }),
  update: (payload) => callApi('updateFollowUp', payload),
};
