/**
 * Drive.gs - Private Google Drive folder tree and document uploads.
 * DOC-01 to DOC-04 & SEC-04: Files are stored privately in HTD_ERP/Candidates/<CandidateID>/<Category>
 * and never shared publicly.
 */

var SUBFOLDER_MAP = {
  'Candidate Photo': 'Photos',
  'Photo': 'Photos',
  'Photos': 'Photos',
  'Enquiry': 'Enquiry',
  'Assessment': 'Assessments',
  'Assessments': 'Assessments',
  'Offer Letter': 'Offer_Letter',
  'Offer_Letter': 'Offer_Letter',
  'Payment': 'Payments',
  'Payments': 'Payments',
  'Joining': 'Joining',
  'Training': 'Training'
};

function getRootDriveFolder_() {
  var configuredId = PropertiesService.getScriptProperties().getProperty('GOOGLE_DRIVE_FOLDER_ID') || APP_CONFIG.DRIVE_FOLDER_ID;
  if (configuredId && configuredId !== 'CONFIGURE_YOUR_DRIVE_FOLDER_ID') {
    return DriveApp.getFolderById(configuredId);
  }
  // Auto-create private HTD_ERP root folder on first run and persist ID
  var iter = DriveApp.getFoldersByName('HTD_ERP');
  var folder = iter.hasNext() ? iter.next() : DriveApp.createFolder('HTD_ERP');
  PropertiesService.getScriptProperties().setProperty('GOOGLE_DRIVE_FOLDER_ID', folder.getId());
  return folder;
}

function getOrCreateSubfolder_(parentFolder, name) {
  var iter = parentFolder.getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return parentFolder.createFolder(name);
}

function ensureRootDriveFolders_() {
  var root = getRootDriveFolder_();
  ['Candidates', 'Assessment_Question_Banks', 'Programs', 'Reports', 'System_Documents'].forEach(function (name) {
    getOrCreateSubfolder_(root, name);
  });
  return root;
}

function ensureCandidateDriveFolder_(candidateId) {
  var root = ensureRootDriveFolders_();
  var candidatesDir = getOrCreateSubfolder_(root, 'Candidates');
  var candFolder = getOrCreateSubfolder_(candidatesDir, candidateId);
  ['Photos', 'Enquiry', 'Assessments', 'Offer_Letter', 'Payments', 'Joining', 'Training'].forEach(function (sub) {
    getOrCreateSubfolder_(candFolder, sub);
  });
  return candFolder;
}

/**
 * Diagnostic helper: Run from Apps Script Editor to verify Drive permissions and
 * inspect the root HTD_ERP folder ID & URL.
 */
function testDriveSetup() {
  var root = ensureRootDriveFolders_();
  Logger.log('Drive Root Folder Name: ' + root.getName());
  Logger.log('Drive Root Folder ID: ' + root.getId());
  Logger.log('Drive Root Folder URL: ' + root.getUrl());
  return { id: root.getId(), name: root.getName(), url: root.getUrl() };
}

function getDocuments_(payload) {
  var rows = readAllRows_('Documents');
  if (payload && payload.candidateId) {
    rows = rows.filter(function (d) { return d.CandidateID === payload.candidateId; });
  }
  if (payload && payload.category) {
    rows = rows.filter(function (d) { return d.Category === payload.category; });
  }
  return rows;
}

function inferMimeType_(fileName, providedMime) {
  if (providedMime && providedMime !== 'application/octet-stream') {
    return providedMime === 'image/jpg' ? 'image/jpeg' : providedMime;
  }
  var lower = String(fileName || '').toLowerCase();
  if (lower.indexOf('.pdf', lower.length - 4) !== -1) return 'application/pdf';
  if (lower.indexOf('.jpg', lower.length - 4) !== -1 || lower.indexOf('.jpeg', lower.length - 5) !== -1) return 'image/jpeg';
  if (lower.indexOf('.png', lower.length - 4) !== -1) return 'image/png';
  if (lower.indexOf('.webp', lower.length - 5) !== -1) return 'image/webp';
  return providedMime || 'application/octet-stream';
}

function uploadDocument_(payload, actor) {
  if (!payload.CandidateID || !payload.FileName || !payload.Base64Data) {
    throw new Error('CandidateID, FileName, and Base64Data are required.');
  }

  var settings = getSettingsMap_();
  var maxMb = Number(settings.MAX_UPLOAD_SIZE_MB || APP_CONFIG.MAX_UPLOAD_MB || 5);
  var mimeType = inferMimeType_(payload.FileName, payload.MimeType);
  if (APP_CONFIG.ALLOWED_MIME_TYPES.indexOf(mimeType) === -1) {
    throw new Error('Unsupported file type: ' + mimeType + '. Allowed: PDF, JPG, PNG, WEBP.');
  }

  var decoded = Utilities.base64Decode(payload.Base64Data);
  var sizeKB = Math.round(decoded.length / 1024);
  if (sizeKB > maxMb * 1024) {
    throw new Error('File exceeds maximum allowed size of ' + maxMb + ' MB.');
  }

  var candFolder = ensureCandidateDriveFolder_(payload.CandidateID);
  var categorySub = SUBFOLDER_MAP[payload.Category] || 'Enquiry';
  var targetFolder = getOrCreateSubfolder_(candFolder, categorySub);

  var blob = Utilities.newBlob(decoded, mimeType, payload.FileName);
  var file = targetFolder.createFile(blob);
  // SEC-04: Ensure private access only
  try {
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  } catch (e) {
    // Ignore if domain policy prevents explicit reset on newly created private file
  }

  var docRec = {
    DocumentID: generatePrefixedId_('DOC'),
    CandidateID: payload.CandidateID,
    Category: payload.Category || 'Enquiry',
    FileName: payload.FileName,
    DriveFileID: file.getId(),
    MimeType: mimeType,
    SizeKB: sizeKB,
    UploadedBy: actor.name || 'System',
    UploadedAt: nowIso_()
  };

  appendObjectRow_('Documents', docRec);
  logActivity_(payload.CandidateID, 'Document Uploaded', 'Uploaded ' + docRec.Category + ': ' + docRec.FileName + ' (' + sizeKB + ' KB)', actor.name, '', docRec.DocumentID);
  return docRec;
}

/**
 * Serves private Drive file bytes back through authenticated Apps Script API
 * so documents are never exposed via public Drive links.
 */
function getDocumentFile_(payload) {
  if (!payload.DriveFileID) throw new Error('DriveFileID is required.');
  var file = DriveApp.getFileById(payload.DriveFileID);
  var blob = file.getBlob();
  return {
    fileName: file.getName(),
    mimeType: blob.getContentType(),
    base64Data: Utilities.base64Encode(blob.getBytes())
  };
}
