import type { OrgType } from '@/generated/prisma/client';
import type { OrgModule } from './modules';

/* ============================================================
   سجلّ القطاعات (Sector registry) — مصدر الحقيقة الوحيد لإتاحة القطاعات
   ------------------------------------------------------------
   قرار المالك (17 أكتوبر 2026):
   - LIVE: منتج منشور — مراكز تحفيظ القرآن فقط (المنتج الأساسي).
   - INTERNAL: قطاع توسّع معتمد قيد التطوير الداخلي — لا يظهر للعامة، ولا تسجيل
     عام، ولا إنشاء إلا للمالك عند تفعيل MASRA_INTERNAL_SECTORS=1 صراحة.
     (المراكز التعليمية والتدريبية، الجمعيات الخيرية، المنظمات الإنسانية)
   - FROZEN: مجمّد — لا إنشاء ولا عرض عام إطلاقًا.
     (المساجد كمنتج مستقل، المشاريع الخاصة، المؤسسات الوقفية، المؤسسات التنموية،
      المراكز المجتمعية)
   لا «قريبًا» علنًا: القطاع يُنشر فقط بعد بوابة الإطلاق وموافقة المالك الصريحة.

   ملاحظة مهمة: نوع قاعدة البيانات MOSQUE هو نوع «مراكز تحفيظ القرآن» الحالي
   (كل مراكز التسجيل الذاتي تُنشأ به) — ليس قطاع «المساجد» المجمّد.
   المؤسسات القائمة من أي نوع تحتفظ بكامل وصولها؛ البوابة على الإنشاء والعرض فقط.
   لا نعدّل enum قاعدة البيانات هنا (القطاع الإنساني بلا نوع بعد — يحتاج ترحيلًا بموافقة).
   ============================================================ */

/** حالة إتاحة القطاع. */
export type SectorStatus = 'LIVE' | 'INTERNAL' | 'FROZEN';

export interface SectorDef {
  /** معرّف ثابت للقطاع (مستقل عن enum قاعدة البيانات). */
  id: string;
  /** نوع المؤسسة الفعلي في قاعدة البيانات، أو null إن لم يُضَف بعد. */
  type: OrgType | null;
  labelKey: string;
  descKey: string;
  icon: string;
  status: SectorStatus;
  /** الأنظمة المقترحة افتراضيًا لهذا القطاع (تُستخدم عند إنشاء مؤسسة). */
  suggestedModules: OrgModule[];
}

export const SECTORS: SectorDef[] = [
  {
    id: 'QURAN_CENTER', type: 'MOSQUE',
    labelKey: 'sector.quran', descKey: 'sector.quran.d',
    icon: 'education/education-education', status: 'LIVE',
    suggestedModules: ['education', 'reports', 'assistant'],
  },
  {
    id: 'EDUCATION_TRAINING', type: 'SCHOOL',
    labelKey: 'sector.educational', descKey: 'sector.educational.d',
    icon: 'education/education-learning', status: 'INTERNAL',
    suggestedModules: ['education', 'documents', 'knowledge', 'reports', 'assistant', 'content', 'finance', 'requests', 'events'],
  },
  {
    id: 'CHARITY', type: 'ASSOCIATION',
    labelKey: 'sector.charity', descKey: 'sector.charity.d',
    icon: 'finance/finance-donations', status: 'INTERNAL',
    suggestedModules: ['operations', 'resources', 'documents', 'knowledge', 'reports', 'assistant', 'content', 'finance', 'requests', 'events'],
  },
  {
    id: 'HUMANITARIAN', type: null,
    labelKey: 'sector.humanitarian', descKey: 'sector.humanitarian.d',
    icon: 'people/people-beneficiaries', status: 'INTERNAL',
    suggestedModules: ['operations', 'resources', 'documents', 'reports', 'finance', 'requests', 'events'],
  },
  {
    id: 'MOSQUE_PRODUCT', type: null,
    labelKey: 'sector.mosque', descKey: 'sector.mosque.d',
    icon: 'organization/organization-institution', status: 'FROZEN', suggestedModules: [],
  },
  {
    id: 'PRIVATE_PROJECT', type: 'PROJECT',
    labelKey: 'sector.project', descKey: 'sector.project.d',
    icon: 'operations/operations-projects', status: 'FROZEN', suggestedModules: [],
  },
  {
    id: 'WAQF', type: null,
    labelKey: 'sector.waqf', descKey: 'sector.waqf.d',
    icon: 'organization/organization-institution', status: 'FROZEN', suggestedModules: [],
  },
  {
    id: 'DEVELOPMENTAL', type: null,
    labelKey: 'sector.developmental', descKey: 'sector.developmental.d',
    icon: 'operations/operations-programs', status: 'FROZEN', suggestedModules: [],
  },
  {
    id: 'COMMUNITY', type: null,
    labelKey: 'sector.community', descKey: 'sector.community.d',
    icon: 'people/people-groups', status: 'FROZEN', suggestedModules: [],
  },
];

type Env = Record<string, string | undefined>;

/** هل فُعّل التطوير الداخلي للقطاعات الجديدة؟ معطّل افتراضيًا في كل البيئات. */
export function internalSectorsEnabled(env: Env = process.env): boolean {
  return env.MASRA_INTERNAL_SECTORS === '1';
}

/** القطاع المطابق لنوع مؤسسة فعلي. */
export function sectorForType(type: OrgType): SectorDef | undefined {
  return SECTORS.find((s) => s.type === type);
}

/** القطاعات المنشورة (تُعرض للعامة ويُسمح بالتسجيل فيها). */
export function liveSectors(): SectorDef[] {
  return SECTORS.filter((s) => s.status === 'LIVE' && s.type !== null);
}

/**
 * القطاعات التي يحق للمالك إنشاء مؤسسة فيها الآن: المنشورة دائمًا،
 * والداخلية فقط عند تفعيل التطوير الداخلي صراحة، والمجمّدة أبدًا. يلزم نوع في القاعدة.
 */
export function creatableSectors(env: Env = process.env): SectorDef[] {
  const internal = internalSectorsEnabled(env);
  return SECTORS.filter((s) => s.type !== null && (s.status === 'LIVE' || (s.status === 'INTERNAL' && internal)));
}

/** فحص الخادم قبل إنشاء مؤسسة بنوع معيّن (لا يكفي إخفاء الخيار في الواجهة). */
export function canCreateOrgType(type: string, env: Env = process.env): boolean {
  return creatableSectors(env).some((s) => s.type === type);
}
