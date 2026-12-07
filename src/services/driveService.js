import { callApi } from './apiClient';
import { createIdempotencyKey, readFileAsBase64, resolveMimeType, validateUploadFile } from '../utils/helpers';

export const driveService = {
  listDocuments: (params = {}) => callApi('getDocuments', params),
  uploadFile: async ({ candidateId, category, file, maxMb }) => {
    const validationErr = validateUploadFile(file, maxMb);
    if (validationErr) throw new Error(validationErr);
    const mimeType = resolveMimeType(file);
    const base64Data = await readFileAsBase64(file);
    return callApi('uploadDocument', {
      CandidateID: candidateId,
      Category: category,
      FileName: file.name,
      MimeType: mimeType,
      SizeKB: Math.max(1, Math.round(file.size / 1024)),
      Base64Data: base64Data,
      idempotencyKey: createIdempotencyKey('DOC'),
    });
  },
  fetchFile: (driveFileId) => callApi('getDocumentFile', { DriveFileID: driveFileId }),
};
