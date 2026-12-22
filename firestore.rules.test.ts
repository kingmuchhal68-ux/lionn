/**
 * Verification suite specification for LION EXCHANGE Firestore Security Rules.
 * Covers all 12 "Dirty Dozen" adversarial payloads defined in security_spec.md.
 * Intended to run with @firebase/rules-unit-testing against the Firestore emulator.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Self-Balance Inflation on Create', path: '/users/user1', op: 'create', payload: { uid: 'user1', role: 'user', balance: 50000 }, expectDenied: true },
  { id: 2, name: 'Self-Role Escalation on Create', path: '/users/user1', op: 'create', payload: { uid: 'user1', role: 'admin', balance: 0 }, expectDenied: true },
  { id: 3, name: 'Self-Balance Inflation on Update', path: '/users/user1', op: 'update', payload: { balance: 999999 }, expectDenied: true },
  { id: 4, name: 'Self-Role Escalation on Update', path: '/users/user1', op: 'update', payload: { role: 'admin' }, expectDenied: true },
  { id: 5, name: 'Shadow Ghost Field Injection', path: '/users/user1', op: 'update', payload: { displayName: 'Hack', isVerified: true }, expectDenied: true },
  { id: 6, name: 'Unverified Admin Email Spoof', path: '/users/user2', op: 'update', auth: { email: 'kingmuchhal68@gmail.com', email_verified: false }, expectDenied: true },
  { id: 7, name: 'Cross-User PII Read', path: '/users/user2', op: 'get', auth: { uid: 'user1' }, expectDenied: true },
  { id: 8, name: 'Users Collection List Scrape', path: '/users', op: 'list', auth: { uid: 'user1' }, expectDenied: true },
  { id: 9, name: 'Forged Transaction Create by User', path: '/transactions/tx1', op: 'create', auth: { uid: 'user1' }, expectDenied: true },
  { id: 10, name: 'Ledger Update/Delete Tampering', path: '/transactions/tx1', op: 'delete', auth: { uid: 'admin1' }, expectDenied: true },
  { id: 11, name: 'Backdated Client Timestamp', path: '/transactions/tx2', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expectDenied: true },
  { id: 12, name: 'Negative Amount / Oversized Reason', path: '/transactions/tx3', op: 'create', payload: { amount: -100, reason: 'x'.repeat(500) }, expectDenied: true },
] as const;
