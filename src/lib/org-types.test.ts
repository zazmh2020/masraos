import { describe, expect, it } from 'vitest';
import { SECTORS, canCreateOrgType, creatableSectors, internalSectorsEnabled, liveSectors, sectorForType } from './org-types';

const OFF = {};
const ON = { MASRA_INTERNAL_SECTORS: '1' };
const ids = (list: { id: string }[]) => list.map((s) => s.id).sort();

describe('sector registry (owner decision 2026-10-17)', () => {
  it('publishes only the Quran-centre product', () => {
    expect(ids(liveSectors())).toEqual(['QURAN_CENTER']);
    expect(sectorForType('MOSQUE')?.id).toBe('QURAN_CENTER'); // نوع MOSQUE = مراكز التحفيظ الحالية
  });

  it('marks exactly the three approved expansion sectors as internal', () => {
    expect(ids(SECTORS.filter((s) => s.status === 'INTERNAL'))).toEqual(['CHARITY', 'EDUCATION_TRAINING', 'HUMANITARIAN']);
  });

  it('freezes mosques, private projects, waqf, development and community', () => {
    expect(ids(SECTORS.filter((s) => s.status === 'FROZEN'))).toEqual(['COMMUNITY', 'DEVELOPMENTAL', 'MOSQUE_PRODUCT', 'PRIVATE_PROJECT', 'WAQF']);
  });

  it('keeps internal sectors off unless explicitly enabled', () => {
    expect(internalSectorsEnabled(OFF)).toBe(false);
    expect(internalSectorsEnabled({ MASRA_INTERNAL_SECTORS: 'true' })).toBe(false);
    expect(ids(creatableSectors(OFF))).toEqual(['QURAN_CENTER']);
    expect(ids(creatableSectors(ON))).toEqual(['CHARITY', 'EDUCATION_TRAINING', 'QURAN_CENTER']); // الإنساني بلا نوع في القاعدة بعد
  });

  it('gates organization creation on the server', () => {
    expect(canCreateOrgType('MOSQUE', OFF)).toBe(true);
    for (const t of ['ASSOCIATION', 'SCHOOL', 'PROJECT']) expect(canCreateOrgType(t, OFF)).toBe(false);
    expect(canCreateOrgType('ASSOCIATION', ON)).toBe(true);
    expect(canCreateOrgType('SCHOOL', ON)).toBe(true);
    expect(canCreateOrgType('PROJECT', ON)).toBe(false); // مجمّد حتى مع التطوير الداخلي
    expect(canCreateOrgType('UNKNOWN', ON)).toBe(false);
  });
});
