import type { CSSProperties, ReactNode } from 'react';
import { numFmt } from './blocks';

/* ============================================================
   رسوم لوحة المركز — خادمية بلا مكتبات. النص كله HTML (لا نص داخل SVG)،
   فتنعكس الأعمدة منطقيًا في RTL ويبقى الترتيب الزمني صحيحًا في اللغتين.
   ============================================================ */

/** نسبة تغيّر بين نافذتين متتاليتين؛ null إن لم توجد قيمة سابقة (لا نخترع نسبة). */
export function deltaPct(value: number, prev: number): number | null {
  if (!prev) return null;
  return Math.round(((value - prev) / prev) * 100);
}

export function Delta({ value, prev, suffix }: { value: number; prev: number; suffix?: string }) {
  const d = deltaPct(value, prev);
  if (d === null) return null;
  const dir = d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
  return <span className={`hx-delta is-${dir}`}><bdi dir="ltr" className="num">{d > 0 ? '+' : ''}{d}%</bdi>{dir !== 'flat' && <span aria-hidden="true">{dir === 'up' ? '↗' : '↘'}</span>}{suffix && <small>{suffix}</small>}</span>;
}

/** رسم مساحي لسلسلتين (الحفظ الجديد والمراجعة) مع تلميح بالتمرير/التركيز/اللمس. */
export function AreaPair({ points, labels }: {
  points: { label: string; short: string; a: number; b: number }[];
  labels: { a: string; b: string; title: string; week: string };
}) {
  const n = points.length;
  const raw = Math.max(4, ...points.map((p) => Math.max(p.a, p.b)));
  const step = Math.ceil(raw / 4 / 5) * 5 || 1;
  const max = step * 4;
  const x = (i: number) => ((i + 0.5) / n) * 100;
  const y = (v: number) => 100 - (v / max) * 100;
  const line = (k: 'a' | 'b') => points.map((p, i) => `${x(i).toFixed(2)},${y(p[k]).toFixed(2)}`).join(' ');
  const area = (k: 'a' | 'b') => `${x(0).toFixed(2)},100 ${line(k)} ${x(n - 1).toFixed(2)},100`;
  return (
    <div className="hx-area">
      <div className="hx-legend" aria-hidden="true"><span><i className="is-a" />{labels.a}</span><span><i className="is-b" />{labels.b}</span></div>
      <div className="hx-plot">
        <div className="hx-y" aria-hidden="true">{[4, 3, 2, 1, 0].map((k) => <span key={k} style={{ insetBlockStart: `${100 - k * 25}%` }}>{numFmt.format(step * k)}</span>)}</div>
        <div className="hx-canvas">
          <svg className="hx-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            {[0, 25, 50, 75, 100].map((g) => <line key={g} x1="0" x2="100" y1={g} y2={g} className="hx-grid" vectorEffect="non-scaling-stroke" />)}
            <polygon points={area('a')} className="hx-fill-a" />
            <polygon points={area('b')} className="hx-fill-b" />
            <polyline points={line('a')} className="hx-line-a" vectorEffect="non-scaling-stroke" />
            <polyline points={line('b')} className="hx-line-b" vectorEffect="non-scaling-stroke" />
          </svg>
          <ol className="hx-cols">
            {points.map((p, i) => (
              <li key={i} className={`hx-col${i < n / 2 ? ' h-start' : ' h-end'}`} style={{ '--ya': 100 - y(p.a), '--yb': 100 - y(p.b), '--i': i, '--r': n - 1 - i } as CSSProperties}>
                <span className="hx-dot is-a" aria-hidden="true" /><span className="hx-dot is-b" aria-hidden="true" />
                <button type="button" className="hx-hit" aria-label={`${labels.week} ${p.label}: ${labels.a} ${p.a}، ${labels.b} ${p.b}`} />
                <span className="hx-tip" role="tooltip"><b>{p.label}</b><span><i className="is-a" />{labels.a}: <bdi className="num">{numFmt.format(p.a)}</bdi></span><span><i className="is-b" />{labels.b}: <bdi className="num">{numFmt.format(p.b)}</bdi></span></span>
              </li>
            ))}
          </ol>
        </div>
        <span aria-hidden="true" />
        <ol className="hx-x" aria-hidden="true">{points.map((p, i) => <li key={i}>{i % 2 === (n - 1) % 2 ? p.short : ''}</li>)}</ol>
      </div>
      <div className="sr-only"><table><caption>{labels.title}</caption><thead><tr><th scope="col">{labels.week}</th><th scope="col">{labels.a}</th><th scope="col">{labels.b}</th></tr></thead>
        <tbody>{points.map((p, i) => <tr key={i}><th scope="row">{p.label}</th><td>{p.a}</td><td>{p.b}</td></tr>)}</tbody></table></div>
    </div>
  );
}

/** حلقة نسبة بأجزاء (المركز HTML). */
export function Ring({ parts, center, sub, size = 132, tone }: {
  parts: { v: number; cls: string }[]; center: ReactNode; sub: ReactNode; size?: number; tone?: string;
}) {
  const total = parts.reduce((a, p) => a + p.v, 0);
  const r = 42, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className={`hx-ring ${tone ?? ''}`} style={{ inlineSize: size, blockSize: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <circle cx="50" cy="50" r={r} className="hx-ring-track" />
        {total > 0 && parts.filter((p) => p.v > 0).map((p, i) => { const len = (p.v / total) * c; const el = <circle key={i} cx="50" cy="50" r={r} className={`hx-ring-seg ${p.cls}`} strokeDasharray={`${Math.max(0, len - (parts.length > 1 ? 2 : 0))} ${c}`} strokeDashoffset={-off} transform="rotate(-90 50 50)" />; off += len; return el; })}
      </svg>
      <span className="hx-ring-c"><b className="num">{center}</b><small>{sub}</small></span>
    </div>
  );
}

/** أعمدة رأسية بقيمها (HTML). */
export function Bars({ items, highlight }: { items: { label: string; v: number }[]; highlight?: number }) {
  const max = Math.max(1, ...items.map((i) => i.v));
  return (
    <ol className="hx-bars">
      {items.map((it, i) => (
        <li key={i} className={i === highlight ? 'is-hi' : ''}>
          <b className="num">{numFmt.format(it.v)}</b>
          <span className="hx-bar" style={{ blockSize: `${Math.max(4, (it.v / max) * 100)}%` }} aria-hidden="true" />
          <small title={it.label}>{it.label}</small>
        </li>
      ))}
    </ol>
  );
}

/** خطوط نسب (0–100%) لعدة سلاسل عبر الأشهر؛ القيمة null تقطع الخط بدل اختراع قيمة. */
export function PercentLines({ points, series, title }: {
  points: { label: string; short: string; values: (number | null)[] }[];
  series: { name: string; cls: string }[];
  title: string;
}) {
  const n = points.length;
  const x = (i: number) => ((i + 0.5) / n) * 100;
  const segs = (k: number) => {
    const out: string[][] = []; let cur: string[] = [];
    points.forEach((p, i) => { const v = p.values[k]; if (v === null) { if (cur.length) out.push(cur); cur = []; } else cur.push(`${x(i).toFixed(2)},${(100 - v).toFixed(2)}`); });
    if (cur.length) out.push(cur);
    return out;
  };
  return (
    <div className="hx-area">
      <div className="hx-legend" aria-hidden="true">{series.map((s) => <span key={s.name}><i className={s.cls} />{s.name}</span>)}</div>
      <div className="hx-plot">
        <div className="hx-y" aria-hidden="true">{[100, 75, 50, 25, 0].map((v) => <span key={v} style={{ insetBlockStart: `${100 - v}%` }}>{v}</span>)}</div>
        <div className="hx-canvas">
          <svg className="hx-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            {[0, 25, 50, 75, 100].map((g) => <line key={g} x1="0" x2="100" y1={g} y2={g} className="hx-grid" vectorEffect="non-scaling-stroke" />)}
            {series.map((s, k) => segs(k).map((sg, j) => sg.length > 1 && <polyline key={`${k}-${j}`} points={sg.join(' ')} className={`hx-ln ${s.cls}`} vectorEffect="non-scaling-stroke" />))}
          </svg>
          <ol className="hx-cols">
            {points.map((p, i) => (
              <li key={i} className={`hx-col${i < n / 2 ? ' h-start' : ' h-end'}`} style={{ '--i': i, '--r': n - 1 - i } as CSSProperties}>
                {series.map((s, k) => p.values[k] === null ? null : <span key={k} className={`hx-dot ${s.cls}`} style={{ insetBlockEnd: `${p.values[k]}%` }} aria-hidden="true" />)}
                <button type="button" className="hx-hit" aria-label={`${p.label}: ${series.map((s, k) => `${s.name} ${p.values[k] === null ? '—' : `${p.values[k]}%`}`).join('، ')}`} />
                <span className="hx-tip" role="tooltip"><b>{p.label}</b>{series.map((s, k) => <span key={k}><i className={s.cls} />{s.name}: <bdi className="num">{p.values[k] === null ? '—' : `${p.values[k]}%`}</bdi></span>)}</span>
              </li>
            ))}
          </ol>
        </div>
        <span aria-hidden="true" />
        <ol className="hx-x" aria-hidden="true">{points.map((p, i) => <li key={i}>{p.short}</li>)}</ol>
      </div>
      <div className="sr-only"><table><caption>{title}</caption><thead><tr><th scope="col">—</th>{series.map((s) => <th key={s.name} scope="col">{s.name}</th>)}</tr></thead>
        <tbody>{points.map((p, i) => <tr key={i}><th scope="row">{p.label}</th>{p.values.map((v, k) => <td key={k}>{v === null ? '—' : `${v}%`}</td>)}</tr>)}</tbody></table></div>
    </div>
  );
}
