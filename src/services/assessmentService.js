import { callApi } from './apiClient';
import { createIdempotencyKey } from '../utils/helpers';

export const assessmentService = {
  list: (filters = {}) => callApi('getAssessments', filters),
  create: (payload) => callApi('createAssessment', { ...payload, idempotencyKey: createIdempotencyKey('ASM') }),
  update: (payload) => callApi('updateAssessment', payload),
  getQuestions: (params = {}) => callApi('getQuestions', params),
  saveQuestion: (payload) => callApi('saveQuestion', payload),
  bulkUploadQuestions: (payload) => callApi('bulkUploadQuestions', payload),
  deleteQuestion: (questionId) => callApi('deleteQuestion', { QuestionID: questionId }),
  submit: (payload, idempotencyKey = createIdempotencyKey('ATT')) =>
    callApi('submitAssessment', { ...payload, idempotencyKey }),
  saveManualEvaluation: (payload) => callApi('saveAssessmentResult', payload),
  getAttempts: (params = {}) => callApi('getAssessmentAttempts', params),
};
