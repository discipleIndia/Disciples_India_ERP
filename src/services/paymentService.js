import { callApi } from './apiClient';
import { createIdempotencyKey } from '../utils/helpers';

export const paymentService = {
  list: (params = {}) => callApi('getPayments', params),
  create: (payload) =>
    callApi('savePayment', { ...payload, idempotencyKey: createIdempotencyKey('PAY') }),
  verify: (payload) => callApi('verifyPayment', payload),
};
