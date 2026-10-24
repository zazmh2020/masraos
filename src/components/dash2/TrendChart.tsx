import type { CSSProperties } from 'react';
import { hasTrend } from '@/lib/metric-value';
import { numFmt } from './blocks';

/* ============================================================
   رسم «الحضور والتسميع عبر الوقت» — خادمي، بلا مكتبات ولا JavaScript.
   • النسبة (خط) على محور 0–100%، وجلسات التسميع (أعمدة) بمقياسها الخاص يظهر رقمها في التلميح.
   • النقاط والتلميحات HTML (لا نص داخل SVG) فتنعكس الأعمدة منطقيًا في RTL: الأقدم يمينًا بالعربية ويسارًا بالإنجليزية.
   • التلميح يظهر بالتمرير والتركيز (لوحة المفاتيح) واللمس، ويُضبط ليبقى داخل البطاقة.
   • لا رسم إلا بثلاثة أسابيع معلومة فأكثر؛ وجدول مخفي لقارئ الشاشة بالقيم نفسها.
   ============================================================ */

export type TrendChartPoint = { label: string; short: string; rate: number | null; sessions: number };

export default function TrendChart({ points, labels }: {
  points: TrendChartPoint[];
  labels: { title: string; rate: string; sessions: string; none: string; noRate: string; week: string };
}) {
  if (!hasTrend(points.map((p) => p.rate))) return <p className="d2-empty">{labels.none}</p>;
  const n = points.length;
  const maxS = Math.max(1, ...points.map((p) => p.sessions));
  const x = (i: number) => ((i + 0.5) / n) * 100;
  // الخط يتخطّى الأسابيع بلا تسجيل فيتقطّع بدل أن يخترع قيمة
  const segs: string[][] = [];
  let cur: string[] = [];
  points.forEach((p, i) => { if (p.rate === null) { if (cur.length) segs.push(cur); cur = []; } else cur.push(`${x(i).toFixed(2)},${(100 - p.rate).toFixed(2)}`); });
  if (cur.length) segs.push(cur);

  return (
    <div className="d2-tc">
      <div className="d2-tc-legend" aria-hidden="true">
        <span><i className="is-rate" />{labels.rate}</span>
        <span><i className="is-sessions" />{labels.sessions}</span>
      </div>
      <div className="d2-tc-plot">
        <div className="d2-tc-y" aria-hidden="true">{[100, 75, 50, 25, 0].map((v) => <span key={v} style={{ insetBlockStart: `${100 - v}%` }}>{v}%</span>)}</div>
        <div className="d2-tc-area">
          <svg className="d2-tc-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            {[0, 25, 50, 75, 100].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} className="d2-tc-grid" vectorEffect="non-scaling-stroke" />)}
            {segs.map((s, k) => s.length > 1 && <polyline key={k} points={s.join(' ')} className="d2-tc-line" vectorEffect="non-scaling-stroke" />)}
          </svg>
          <ol className="d2-tc-cols">
            {points.map((p, i) => {
              const edge = (i < 2 ? ' is-start' : i >= n - 2 ? ' is-end' : '') + (i < n / 2 ? ' h-start' : ' h-end');
              const high = (p.rate ?? 0) > 62 ? ' is-below' : '';
              const tip = `${labels.week} ${p.label}: ${labels.rate} ${p.rate === null ? labels.noRate : `${p.rate}%`} · ${labels.sessions} ${numFmt.format(p.sessions)}`;
              return (
                <li key={i} className={`d2-tc-col${edge}${high}`} style={{ '--y': p.rate ?? 0, '--b': (p.sessions / maxS) * 100, '--i': i, '--r': n - 1 - i } as CSSProperties}>
                  <span className="d2-tc-bar" aria-hidden="true" />
                  {p.rate !== null && <span className="d2-tc-dot" aria-hidden="true" />}
                  <button type="button" className="d2-tc-hit" aria-label={tip} />
                  <span className="d2-tc-tip" role="tooltip">
                    <b>{p.label}</b>
                    <span><i className="is-rate" />{labels.rate}: <bdi className="num">{p.rate === null ? labels.noRate : `${p.rate}%`}</bdi></span>
                    <span><i className="is-sessions" />{labels.sessions}: <bdi className="num">{numFmt.format(p.sessions)}</bdi></span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <span aria-hidden="true" />
        <ol className="d2-tc-x" aria-hidden="true">{points.map((p, i) => <li key={i}>{p.short}</li>)}</ol>
      </div>
      <div className="sr-only"><table>
        <caption>{labels.title}</caption>
        <thead><tr><th scope="col">{labels.week}</th><th scope="col">{labels.rate}</th><th scope="col">{labels.sessions}</th></tr></thead>
        <tbody>{points.map((p, i) => <tr key={i}><th scope="row">{p.label}</th><td>{p.rate === null ? labels.noRate : `${p.rate}%`}</td><td>{p.sessions}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}
