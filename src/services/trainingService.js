import { callApi } from './apiClient';

export const trainingService = {
  getAll: (params = {}) => callApi('getTraining', params),
  saveRecord: (payload) => callApi('saveTrainingRecord', payload),
  saveMonthlyProgress: (payload) => callApi('saveTrainingProgress', payload),
  confirmCompletion: (payload) => callApi('confirmCompletion', payload),
};
