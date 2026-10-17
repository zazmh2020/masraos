import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ session: vi.fn(), findOrg: vi.fn(), findUser: vi.fn(), create: vi.fn() }));
vi.mock('@/lib/session-guard', () => ({ getVerifiedSession: m.session }));
vi.mock('@/lib/prisma', () => ({ prisma: { organization: { findUnique: m.findOrg, create: m.create }, user: { findUnique: m.findUser } } }));

import { POST } from './route';

const req = (type: string) => new Request('https://masraos.test/api/admin/organizations', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'QA', slug: 'qa-org', type, adminName: 'QA', adminEmail: 'qa@example.test', adminPassword: 'qa-password-1' }),
});

describe('owner organization creation respects the sector registry', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.session.mockResolvedValue({ role: 'PLATFORM_OWNER', userId: 'owner' });
    m.findOrg.mockResolvedValue(null);
    m.findUser.mockResolvedValue(null);
    m.create.mockResolvedValue({ id: 'o1', slug: 'qa-org' });
  });
  afterEach(() => { delete process.env.MASRA_INTERNAL_SECTORS; });

  it('refuses internal (unlaunched) sectors by default, before touching the database', async () => {
    for (const type of ['ASSOCIATION', 'SCHOOL']) {
      expect((await POST(req(type))).status).toBe(403);
    }
    expect(m.create).not.toHaveBeenCalled();
  });

  it('always refuses frozen sectors, even with internal development enabled', async () => {
    process.env.MASRA_INTERNAL_SECTORS = '1';
    expect((await POST(req('PROJECT'))).status).toBe(403);
    expect(m.create).not.toHaveBeenCalled();
  });

  it('still creates Quran centres (the published product)', async () => {
    const res = await POST(req('MOSQUE'));
    expect(res.status).toBeLessThan(300);
    expect(m.create).toHaveBeenCalledTimes(1);
  });

  it('allows internal sectors only when explicitly enabled', async () => {
    process.env.MASRA_INTERNAL_SECTORS = '1';
    expect((await POST(req('ASSOCIATION'))).status).toBeLessThan(300);
  });
});
