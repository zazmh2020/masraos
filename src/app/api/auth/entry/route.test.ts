import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock('@/lib/session-guard', () => ({ getVerifiedSession: m.session }));
process.env.NEXT_PUBLIC_APP_PATH_ROUTING = '1';

import { GET } from './route';

const req = () => new Request('https://masraos.com/api/auth/entry', { headers: { host: 'masraos.com' } });
const base = { userId: 'u1', email: 'a@example.test', name: 'A', sessionVersion: 0 };

describe('mobile sign-in entry', () => {
  beforeEach(() => m.session.mockReset());

  it('sends visitors without a valid session to the login page', async () => {
    m.session.mockResolvedValue(null);
    const res = await GET(req());
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('https://masraos.com/login');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('sends a signed-in organization member to their organization space', async () => {
    m.session.mockResolvedValue({ ...base, role: 'ORG_ADMIN', organizationId: 'o1', organizationSlug: 'alnoor' });
    expect((await GET(req())).headers.get('location')).toBe('https://masraos.com/org/alnoor');
  });

  it('sends the platform owner to the owner dashboard', async () => {
    m.session.mockResolvedValue({ ...base, role: 'PLATFORM_OWNER', organizationId: null, organizationSlug: null });
    expect((await GET(req())).headers.get('location')).toBe('https://masraos.com/admin');
  });
});
