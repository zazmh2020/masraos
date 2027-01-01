/** العنصر النشط الوحيد في مجموعة تنقّل: صاحب أطول مسار يطابق الصفحة الحالية (فلا يُضاء «نظرة عامة» مع صفحاتها الفرعية). */
export function activeNavHref(pathname: string, items: { href: string; match?: string[] }[]): string | null {
  let best: string | null = null;
  let length = -1;
  for (const item of items) {
    for (const path of [item.href, ...(item.match ?? [])]) {
      if ((pathname === path || pathname.startsWith(`${path}/`)) && path.length > length) { best = item.href; length = path.length; }
    }
  }
  return best;
}
