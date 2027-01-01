import { describe, expect, it } from 'vitest';
import { activeNavHref } from './nav-active';

const items = [{ href: '/e' }, { href: '/e/students' }, { href: '/e/plans' }, { href: '/fees', match: ['/fees'] }];

describe('activeNavHref', () => {
  it('picks only the most specific item', () => {
    expect(activeNavHref('/e/plans', items)).toBe('/e/plans');
    expect(activeNavHref('/e/students/42', items)).toBe('/e/students');
  });
  it('falls back to the section overview for pages without their own item', () => {
    expect(activeNavHref('/e', items)).toBe('/e');
    expect(activeNavHref('/e/teachers', items)).toBe('/e');
  });
  it('does not match by name prefix and returns null outside the group', () => {
    expect(activeNavHref('/e/students-old', items)).toBe('/e');
    expect(activeNavHref('/feesx', items)).toBeNull();
  });
});
