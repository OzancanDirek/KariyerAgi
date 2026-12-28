// API hata kodu → hatanın ait olduğu alan(lar). Formda bulunan ilk alan işaretlenir.
// Burada olmayan kodlar formun üstünde genel mesaj olarak gösterilir.
const fieldsByCode = {
  'AUTH-003': ['email'], 'AUTH-004': ['password'], 'AUTH-008': ['email'], 'AUTH-015': ['telefon', 'phone'], 'AUTH-016': ['telefon', 'phone'],
  'AUTH-017': ['telefon', 'phone'], 'AUTH-018': ['password'], 'AUTH-019': ['password'], 'AUTH-021': ['password'], 'AUTH-001': ['ad', 'firstName'],
  'PRO-002': ['firstName'], 'PRO-003': ['phone'], 'PRO-004': ['location'],
  'CAR-004': ['experienceLevel', 'targetSeniority'], 'CAR-006': ['preferredLocationsText'],
  'EXP-001': ['position'], 'EXP-002': ['startDate'], 'EXP-003': ['employmentType'], 'EXP-004': ['description'],
  'EDU-001': ['institution'], 'EDU-003': ['degree'], 'EDU-004': ['startDate'], 'EDU-005': ['gradeAverage'],
  'CER-001': ['name'], 'CER-002': ['issuer'], 'CER-004': ['verificationUrl'], 'CER-005': ['issueDate'], 'CER-011': ['issueDate'], 'CER-008': ['file'],
  'PRJ-001': ['name'], 'PRJ-003': ['projectUrl'], 'PRJ-004': ['technologiesText'], 'PRJ-005': ['startDate'],
  'SKL-002': ['skillName'], 'CCR-001': ['roleTitle'], 'CCR-005': ['roleTitle'],
  'COM-006': ['inviteEmail'], 'COM-007': ['inviteEmail'], 'RES-003': ['url'],
};

export const fieldsForError = (code) => fieldsByCode[code] ?? [];
