import type { CSSProperties, ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Icon from '@/components/Icon';
import { BRAND_COLORS } from '@/lib/brand-colors';
import '@/styles/org.css';
import '@/styles/calm.css';
import '@/styles/calm-org.css';
import './style-guide.css';

/* ============================================================
   دليل ألوان مسرى — للمراجعة الداخلية فقط (لا يظهر في الإنتاج).
   يستخدم أصناف الواجهة الفعلية، فأي تغيير في colors.css يظهر هنا وفي الموقع معًا.
   ============================================================ */

export const metadata: Metadata = { title: 'دليل الألوان — مسرى', robots: { index: false, follow: false } };

type Swatch = { name: string; value: string; token: string; use: string };

const IDENTITY: Swatch[] = [
  { name: 'الأساسي', value: BRAND_COLORS.primary, token: '--masra-primary', use: 'الأزرار الرئيسية والروابط والعنصر المحدَّد' },
  { name: 'الداكن', value: BRAND_COLORS.deep, token: '--masra-deep', use: 'الخلفيات الداكنة والفوتر والعناوين القوية' },
  { name: 'المساند', value: BRAND_COLORS.support, token: '--masra-support', use: 'الرسوم والتفاصيل وحدود المرور، لا للنص الصغير' },
  { name: 'الفاتح', value: BRAND_COLORS.soft, token: '--masra-soft', use: 'الحدود البنفسجية والأيقونات والنص على الداكن' },
  { name: 'الحبري', value: BRAND_COLORS.ink, token: '--masra-ink', use: 'النص الأساسي' },
];
const NEUTRAL: Swatch[] = [
  { name: 'أبيض', value: BRAND_COLORS.white, token: '--white', use: 'البطاقات والنوافذ' },
  { name: 'أبيض مائل', value: BRAND_COLORS.offWhite, token: '--gray-50', use: 'خلفية الصفحات' },
  { name: 'رمادي فاتح', value: BRAND_COLORS.lightGray, token: '--gray-100', use: 'رؤوس الجداول والمعطّل' },
  { name: 'رمادي', value: BRAND_COLORS.gray, token: '--gray-400', use: 'حدود الحقول والزخرفي فقط' },
  { name: 'فحمي', value: BRAND_COLORS.charcoal, token: '--gray-800', use: 'أصل النص الثانوي' },
];
const STATUS: Swatch[] = [
  { name: 'نجاح', value: BRAND_COLORS.success, token: '--success-base', use: 'حاضر، مكتمل، نشط' },
  { name: 'خطأ', value: BRAND_COLORS.error, token: '--error-base', use: 'غائب، حذف، فشل' },
  { name: 'تنبيه', value: BRAND_COLORS.warning, token: '--warning-base', use: 'متأخر، قيد الانتظار' },
  { name: 'معلومة', value: BRAND_COLORS.info, token: '--info-base', use: 'رسالة توضيحية' },
];

const ROLES: [string, string, string][] = [
  ['أساسي', '--color-primary', 'الإجراء الرئيسي'],
  ['ثانوي', '--color-secondary', 'الأسطح الداكنة'],
  ['تمييز', '--color-accent', 'التفاصيل والرسوم'],
  ['خلفية الصفحة', '--surface-page', 'خلف البطاقات'],
  ['خلفية ثانوية', '--surface-secondary', 'رؤوس الجداول'],
  ['خلفية بنفسجية خفيفة', '--surface-brand-soft', 'مساحات مميّزة'],
  ['البطاقة', '--surface-card', 'البطاقات والنوافذ'],
  ['النص الأساسي', '--text-primary', 'العناوين والمحتوى'],
  ['النص الثانوي', '--text-secondary', 'الوصف والبيانات'],
  ['الرابط', '--text-link', 'الروابط'],
  ['الحد الافتراضي', '--border-default', 'البطاقات والفواصل'],
  ['الحد البنفسجي', '--border-brand', 'الأزرار الثانوية'],
  ['الأيقونة', '--icon-default', 'أيقونات الواجهة'],
  ['أيقونة الهوية', '--icon-brand', 'الأيقونات المهمة'],
];

const STATES: { label: string; primary: CSSProperties; outline: CSSProperties; field: CSSProperties }[] = [
  { label: 'عادي', primary: {}, outline: {}, field: {} },
  {
    label: 'مرور',
    primary: { background: 'var(--btn-bg-hover)', borderColor: 'var(--btn-bg-hover)' },
    outline: { background: 'var(--state-hover-bg)', borderColor: 'var(--state-selected-border)' },
    field: { borderColor: 'var(--field-border-hover)' },
  },
  {
    label: 'ضغط',
    primary: { background: 'var(--btn-bg-active)', borderColor: 'var(--btn-bg-active)' },
    outline: { background: 'var(--state-active-bg)', borderColor: 'var(--state-selected-border)' },
    field: { borderColor: 'var(--field-border-focus)' },
  },
  {
    label: 'تركيز',
    primary: { outline: '2px solid var(--focus-ring)', outlineOffset: 2 },
    outline: { outline: '2px solid var(--focus-ring)', outlineOffset: 2 },
    field: { borderColor: 'var(--field-border-focus)', boxShadow: '0 0 0 3px var(--focus-halo)' },
  },
  {
    label: 'محدَّد',
    primary: {},
    outline: { background: 'var(--state-selected-bg)', borderColor: 'var(--state-selected-border)', color: 'var(--state-selected-text)' },
    field: { background: 'var(--state-selected-bg)', borderColor: 'var(--state-selected-border)' },
  },
];

const ROWS: [string, string, 'ok' | 'bad' | 'wait', string][] = [
  ['عبدالله الشهري', 'حلقة النور', 'ok', 'حاضر'],
  ['يوسف القحطاني', 'حلقة الفجر', 'wait', 'متأخر'],
  ['عمر الدوسري', 'حلقة النور', 'bad', 'غائب'],
];

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="sg-sec">
      <h2>{title}</h2>
      {note && <p className="sg-note">{note}</p>}
      {children}
    </section>
  );
}

function Swatches({ items }: { items: Swatch[] }) {
  return (
    <div className="sg-swatches">
      {items.map((s) => (
        <div className="sg-swatch" key={s.token}>
          <span className="sg-chip" style={{ background: `var(${s.token})` }} />
          <b>{s.name}</b>
          <code dir="ltr">{s.value}</code>
          <code dir="ltr" className="sg-token">{s.token}</code>
          <small>{s.use}</small>
        </div>
      ))}
    </div>
  );
}

export default function StyleGuide() {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <main className="org-app masra-ui sg" dir="rtl">
      <header className="sg-head">
        <h1>دليل ألوان مسرى</h1>
        <p>كل لون في الموقع مصدره ملف واحد: <code dir="ltr">src/styles/colors.css</code></p>
      </header>

      <Section title="ألوان الهوية"><Swatches items={IDENTITY} /></Section>
      <Section title="الألوان المحايدة"><Swatches items={NEUTRAL} /></Section>
      <Section title="ألوان الحالات" note="للتنبيهات والشارات فقط. النص يستخدم درجة أغمق من اللون نفسه ليبقى مقروءًا."><Swatches items={STATUS} /></Section>

      <Section title="وظيفة كل لون" note="المكوّنات تستخدم هذه الأسماء، لا القيم الخام.">
        <div className="sg-roles">
          {ROLES.map(([name, token, use]) => (
            <div key={token}>
              <span className="sg-dot" style={{ background: `var(${token})` }} />
              <b>{name}</b>
              <small>{use}</small>
              <code dir="ltr">{token}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="الأزرار">
        <div className="sg-row">
          <button type="button" className="org-btn org-btn-primary">حفظ التغييرات</button>
          <button type="button" className="org-btn org-btn-outline">إلغاء</button>
          <button type="button" className="org-btn org-btn-ghost">تفاصيل</button>
          <button type="button" className="org-btn org-btn-danger">حذف الحلقة</button>
          <button type="button" className="org-btn org-btn-primary" disabled>معطّل</button>
          <button type="button" className="org-btn org-btn-outline" disabled>معطّل</button>
        </div>
      </Section>

      <Section title="حالات التفاعل" note="القيم نفسها لكل الأزرار والحقول والقوائم.">
        <div className="sg-states">
          {STATES.map((s) => (
            <div key={s.label}>
              <small>{s.label}</small>
              <span className="org-btn org-btn-primary" style={s.primary}>إضافة طالب</span>
              <span className="org-btn org-btn-outline" style={s.outline}>تصدير</span>
              <span className="sg-field" style={s.field}>اسم الطالب</span>
            </div>
          ))}
          <div>
            <small>معطّل</small>
            <button type="button" className="org-btn org-btn-primary" disabled>إضافة طالب</button>
            <button type="button" className="org-btn org-btn-outline" disabled>تصدير</button>
            <span className="sg-field" style={{ background: 'var(--state-disabled-bg)', borderColor: 'var(--state-disabled-border)', color: 'var(--state-disabled-text)' }}>اسم الطالب</span>
          </div>
        </div>
      </Section>

      <Section title="البطاقات">
        <div className="sg-cards">
          <div className="org-panel">
            <h3>حلقة النور</h3>
            <p>18 طالبًا، بعد العصر. آخر تسميع قبل ساعتين.</p>
            <span className="org-badge is-on">نشطة</span>
          </div>
          <div className="org-stat"><span className="org-stat-label">الطلاب</span><span className="org-stat-value">84</span></div>
          <div className="sg-deep">
            <h3>سطح داكن</h3>
            <p>النص أبيض، والثانوي فاتح.</p>
            <a href="#forms">رابط على الداكن</a>
          </div>
        </div>
      </Section>

      <Section title="النماذج">
        <div className="org-panel" id="forms">
          <div className="org-field-row">
            <div className="org-field"><label htmlFor="sg-n">اسم الطالب</label><input id="sg-n" defaultValue="عبدالله الشهري" /></div>
            <div className="org-field"><label htmlFor="sg-h">الحلقة</label><select id="sg-h"><option>حلقة النور</option><option>حلقة الفجر</option></select></div>
            <div className="org-field">
              <label htmlFor="sg-m">جوال ولي الأمر</label>
              <input id="sg-m" dir="ltr" inputMode="tel" placeholder="05xxxxxxxx" aria-invalid="true" aria-describedby="sg-me" />
              <span id="sg-me" className="sg-err">أدخل رقمًا من 10 أرقام</span>
            </div>
            <div className="org-field"><label htmlFor="sg-d">رقم الطالب</label><input id="sg-d" value="1042" disabled readOnly /></div>
          </div>
        </div>
      </Section>

      <Section title="الجداول والشارات">
        <div className="org-table-wrap">
          <table className="org-table">
            <thead><tr><th>الطالب</th><th>الحلقة</th><th>الحضور</th></tr></thead>
            <tbody>
              {ROWS.map(([name, halaqa, tone, label]) => (
                <tr key={name}><td>{name}</td><td>{halaqa}</td><td><span className={`sg-badge is-${tone}`}>{label}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="الرسائل">
        <div className="sg-msgs">
          {([['ok', 'check', 'تم حفظ الحضور.'], ['bad', 'alert', 'تعذّر الحفظ. تحقّق من الاتصال ثم أعد المحاولة.'], ['wait', 'pending', 'ثلاثة طلاب لم يُسجَّل حضورهم بعد.'], ['info', 'notifications', 'يبدأ الشهر الجديد غدًا.']] as const).map(([tone, icon, text]) => (
            <p key={tone} className={`sg-msg is-${tone}`}><Icon name={icon} size={20} />{text}</p>
          ))}
        </div>
      </Section>

      <Section title="النوافذ">
        <div className="sg-overlay">
          <div className="org-modal" role="group" aria-label="مثال نافذة تأكيد">
            <h3>حذف الحلقة؟</h3>
            <p>سيُنقل طلابها إلى قائمة «بلا حلقة».</p>
            <div className="org-modal-actions">
              <button type="button" className="org-btn org-btn-danger">حذف</button>
              <button type="button" className="org-btn org-btn-outline">إلغاء</button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="الرسوم البيانية" note="درجات الهوية فقط. ألوان الحالة تظهر حين يمثّل الرسم حالة مثل الحضور والغياب.">
        <div className="sg-bars" aria-hidden="true">
          {[64, 88, 52, 76].map((h, i) => <span key={h} style={{ blockSize: `${h}%`, background: `var(--chart-${i + 1})` }} />)}
        </div>
      </Section>
    </main>
  );
}
