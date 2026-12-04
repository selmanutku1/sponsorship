/**
 * Security rules verification specification for Sponsorship Firestore Rules.
 * Covers all 12 "Dirty Dozen" adversarial payloads defined in security_spec.md.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update';
  path: string;
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'PII Cross-Read on /users/{otherUid}',
    operation: 'get',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection (isAdmin: true) on UserAccount create',
    operation: 'create',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', isAdmin: true },
  },
  {
    id: 3,
    name: 'Athlete Self-Verification Spoofing on TalentProfile create',
    operation: 'create',
    path: '/profiles/prof-1',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'userA', verificationStatus: 'Doğrulandı' },
  },
  {
    id: 4,
    name: 'Athlete Verification Escalation on TalentProfile update',
    operation: 'update',
    path: '/profiles/prof-1',
    expected: 'PERMISSION_DENIED',
    payload: { verificationStatus: 'Doğrulandı' },
  },
  {
    id: 5,
    name: 'Identity Spoofing on Campaign create',
    operation: 'create',
    path: '/campaigns/camp-1',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'otherUser' },
  },
  {
    id: 6,
    name: 'Orphaned CampaignApplication on non-existent parent campaign',
    operation: 'create',
    path: '/campaigns/missing-camp/applications/app-1',
    expected: 'PERMISSION_DENIED',
    payload: { campaignId: 'missing-camp', applicantUid: 'userA' },
  },
  {
    id: 7,
    name: 'Forged campaignOwnerId on CampaignApplication create',
    operation: 'create',
    path: '/campaigns/camp-1/applications/app-1',
    expected: 'PERMISSION_DENIED',
    payload: { campaignId: 'camp-1', campaignOwnerId: 'wrongOwner' },
  },
  {
    id: 8,
    name: 'Applicant Self-Approval on CampaignApplication update',
    operation: 'update',
    path: '/campaigns/camp-1/applications/app-1',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Onaylandı' },
  },
  {
    id: 9,
    name: 'Terminal State Tampering on completed Campaign',
    operation: 'update',
    path: '/campaigns/camp-done',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Yayında' },
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery on Campaign create',
    operation: 'create',
    path: '/campaigns/camp-2',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 11,
    name: 'Resource Poisoning via Oversized Document ID (>128 chars)',
    operation: 'create',
    path: `/profiles/${'a'.repeat(140)}`,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unverified Email Admin Spoof',
    operation: 'update',
    path: '/profiles/prof-1',
    expected: 'PERMISSION_DENIED',
    payload: { verificationStatus: 'Doğrulandı' },
  },
];
