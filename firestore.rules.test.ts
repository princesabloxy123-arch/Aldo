// Security Rules Test Specification (Reference Verification Harness)
// Verifies that all 12 Dirty Dozen payloads fail with PERMISSION_DENIED under firestore.rules.

export const DIRTY_DOZEN_CASES = [
  { id: 1, path: 'users/attacker', op: 'create', payload: { role: 'admin' }, expected: 'PERMISSION_DENIED' },
  { id: 2, path: 'users/attacker', op: 'create', payload: { saturdayAccess: true }, expected: 'PERMISSION_DENIED' },
  { id: 3, path: 'users/attacker', op: 'update', payload: { isVip: true }, expected: 'PERMISSION_DENIED' },
  { id: 4, path: 'users/victim', op: 'get', payload: null, expected: 'PERMISSION_DENIED' },
  { id: 5, path: 'orders/o1', op: 'create', auth: { email_verified: false }, expected: 'PERMISSION_DENIED' },
  { id: 6, path: 'orders/o1', op: 'create', payload: { status: 'approved' }, expected: 'PERMISSION_DENIED' },
  { id: 7, path: 'orders/o1', op: 'create', payload: { userId: 'victim' }, expected: 'PERMISSION_DENIED' },
  { id: 8, path: 'orders/o1', op: 'update', payload: { status: 'approved' }, expected: 'PERMISSION_DENIED' },
  { id: 9, path: 'entitlements/attacker_mat1', op: 'create', payload: { userId: 'attacker' }, expected: 'PERMISSION_DENIED' },
  { id: 10, path: 'materials/paidMat/protected/payload', op: 'get', payload: null, expected: 'PERMISSION_DENIED' },
  { id: 11, path: 'platformConfig/settings', op: 'update', payload: { pixKey: 'hacker@pix' }, expected: 'PERMISSION_DENIED' },
  { id: 12, path: 'orders/invalid$id', op: 'create', payload: {}, expected: 'PERMISSION_DENIED' },
] as const;
