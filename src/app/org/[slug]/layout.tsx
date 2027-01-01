import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { requireOrgAccess } from '@/lib/org';
import { prisma } from '@/lib/prisma';
import {
  canViewUsers, canManageSettings, canViewProjects, canViewStructure,
  canViewCampaigns, canViewBeneficiaries, canViewKnowledge, canViewReports,
  canViewDocuments, canUseAssistant, canManageUsers, canViewRequests, canViewFinance,
  canScanPoints, canViewEducation,
} from '@/lib/permissions';
import OrgShell, { type NavEntry } from '@/components/OrgShell';
import { getSession } from '@/lib/session';
import { getOrgInbox } from '@/lib/inbox';
import { moduleEnabled } from '@/lib/modules';
import { isGuardianUser } from '@/lib/dashboard/education';
import { isAssistantConfigured } from '@/lib/anthropic';
import { getT } from '@/lib/i18n/server';
import { orgKey } from '@/lib/i18n/dictionaries';
import '@/styles/org.css';
// الواجهة الهادئة: رموز مشتركة + جلد يعيد تشكيل الهيكل (يُحمَّل بعد org.css)
import '@/styles/calm.css';
import '@/styles/calm-org.css';

export const dynamic = 'force-dynamic';

/** أيقونة التبويب (favicon) واسم التبويب حسب هوية كل جهة. */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const org = await prisma.organization.findUnique({ where: { slug }, select: { name: true, faviconUrl: true, logoUrl: true } });
  if (!org) return {};
  const icon = org.faviconUrl || org.logoUrl;
  return {
    title: { default: org.name, template: `%s · ${org.name}` },
    ...(icon ? { icons: { icon } } : {}),
  };
}

/* الطبقات الثلاث للتنقّل:
   1) العمل المؤسسي  2) المعرفة والذكاء  3) إدارة النظام */
export default async function OrgLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { user, org } = await requireOrgAccess(slug);
  // الفاعل بقدراته الفعّالة (الدور المخصّص إن وُجد) — لتعكس القائمة صلاحياته
  const r = user;
  const base = `/org/${org.slug}`;
  const inbox = await getOrgInbox(org.id, user);
  const { t } = await getT();
  const session = await getSession();
  const isDemo = !!session?.demo; // جلسة عرض تجريبي → شريط تنبيه + منع التعديلات

  // الوحدات المفعّلة لهذه المؤسسة
  const md = org.disabledModules;
  // هل هذا الحساب وليّ أمر مرتبط؟ (لإظهار بوّابة المتابعة)
  const isGuardian = await isGuardianUser(org.id, user.id);

  // الطبقة الأولى — العمل المؤسسي (الصلاحية + تفعيل الوحدة)
  const orgSection = canViewStructure(r) || canViewUsers(r) || canManageSettings(r);
  const opsSection = (canViewProjects(r) || canViewCampaigns(r)) && moduleEnabled(md, 'operations');
  const resourcesSection = canViewBeneficiaries(r) && moduleEnabled(md, 'resources');
  const educationSection = canViewProjects(r) && moduleEnabled(md, 'education'); // موظفو المؤسسة يديرون التعليم

  const nav: NavEntry[] = [
    { kind: 'link', href: base, label: t('onav.dashboard'), icon: 'home' },
    ...(orgSection
      ? ([{ kind: 'link', href: `${base}/organization`, label: t(orgKey('onav.organization', org.type)), icon: 'organization',
          match: [`${base}/organization`, `${base}/structure`, `${base}/users`] }] as NavEntry[])
      : []),
    ...(opsSection
      ? ([{ kind: 'link', href: `${base}/operations`, label: t('onav.operations'), icon: 'operations',
          match: [`${base}/operations`, `${base}/projects`, `${base}/programs`, `${base}/campaigns`, `${base}/donations`] }] as NavEntry[])
      : []),
    ...(resourcesSection
      ? ([{ kind: 'link', href: `${base}/resources`, label: t('onav.resources'), icon: 'resources',
          match: [`${base}/resources`, `${base}/beneficiaries`] }] as NavEntry[])
      : []),
    ...(educationSection
      ? ([{
          kind: 'group', label: t('onav.education'), icon: 'education',
          children: [
            { href: `${base}/education`, label: t('onav.eduOverview') },
            // الصفحات اليومية — بنفس شرط دخول صفحاتها (canViewEducation)
            ...(canViewEducation(r)
              ? [
                  { href: `${base}/education/students`, label: t('pg.students.title') },
                  { href: `${base}/education/halaqat`, label: t('pg.halaqat.title') },
                  { href: `${base}/education/attendance`, label: t('pg.attendance.title') },
                  { href: `${base}/education/memorization`, label: t('pg.memorization.title') },
                  { href: `${base}/education/monthly`, label: t('qm.title') },
                ]
              : []),
            { href: `${base}/education/my-halaqat`, label: t('onav.myHalaqat') },
            { href: `${base}/education/plans`, label: t('onav.plans') },
            { href: `${base}/education/competitions`, label: t('onav.competitions') },
            { href: `${base}/education/certificates`, label: t('onav.certificates') },
            { href: `${base}/education/guardians`, label: t('onav.guardians') },
            { href: `${base}/education/statistics`, label: t('onav.statistics') },
            { href: `${base}/fees`, label: t('onav.fees'), match: [`${base}/fees`] },
          ],
        }] as NavEntry[])
      : []),
    ...(isGuardian
      ? ([{ kind: 'link', href: `${base}/guardian`, label: t('onav.guardianPortal'), icon: 'users', match: [`${base}/guardian`] }] as NavEntry[])
      : []),
    ...(canScanPoints(r)
      ? ([{ kind: 'link', href: `${base}/points`, label: t('onav.points'), icon: 'identity', match: [`${base}/points`] }] as NavEntry[])
      : []),
    ...(canViewFinance(r) && moduleEnabled(md, 'finance')
      ? ([{ kind: 'link', href: `${base}/finance`, label: t('onav.finance'), icon: 'donations', match: [`${base}/finance`] }] as NavEntry[])
      : []),
    ...(canViewRequests(r) && moduleEnabled(md, 'requests')
      ? ([{ kind: 'link', href: `${base}/requests`, label: t('onav.requests'), icon: 'documents',
          match: [`${base}/requests`] }] as NavEntry[])
      : []),
    ...(moduleEnabled(md, 'events')
      ? ([{ kind: 'link', href: `${base}/events`, label: t('onav.events'), icon: 'competitions', match: [`${base}/events`] }] as NavEntry[])
      : []),

    // الطبقة الثانية — المعرفة والذكاء
    { kind: 'divider', label: t('onav.div.knowledge') },
    { kind: 'link', href: `${base}/search`, label: t('onav.search'), icon: 'search', match: [`${base}/search`] },
    { kind: 'link', href: `${base}/notifications`, label: t('onav.notifications'), icon: 'notifications', match: [`${base}/notifications`] },
    { kind: 'link', href: `${base}/messages`, label: t('onav.messages'), icon: 'messages', match: [`${base}/messages`] },
    ...(canViewDocuments(r) && moduleEnabled(md, 'documents')
      ? ([{ kind: 'link', href: `${base}/documents`, label: t('onav.documents'), icon: 'documents' }] as NavEntry[])
      : []),
    ...(canViewKnowledge(r) && moduleEnabled(md, 'knowledge')
      ? ([{ kind: 'link', href: `${base}/knowledge`, label: t('onav.knowledge'), icon: 'knowledge' }] as NavEntry[])
      : []),
    ...(canViewReports(r) && moduleEnabled(md, 'reports')
      ? ([{ kind: 'link', href: `${base}/reports`, label: t('onav.reports'), icon: 'reports' }] as NavEntry[])
      : []),
    { kind: 'link', href: `${base}/identity`, label: t('onav.identity'), icon: 'identity' },

    // الطبقة الثالثة — إدارة النظام
    { kind: 'divider', label: t('onav.div.system') },
    ...(canManageSettings(r) && moduleEnabled(md, 'content')
      ? ([{ kind: 'link', href: `${base}/content`, label: t('onav.content'), icon: 'content' }] as NavEntry[])
      : []),
    ...(canManageUsers(r)
      ? ([{ kind: 'link', href: `${base}/admin`, label: t('onav.admin'), icon: 'admin' }] as NavEntry[])
      : []),
    ...(canManageUsers(r)
      ? ([{ kind: 'link', href: `${base}/audit`, label: t('onav.audit'), icon: 'reports', match: [`${base}/audit`] }] as NavEntry[])
      : []),
    ...(canManageSettings(r)
      ? ([{ kind: 'link', href: `${base}/billing`, label: t('onav.billing'), icon: 'operations', match: [`${base}/billing`] }] as NavEntry[])
      : []),
    { kind: 'link', href: `${base}/settings`, label: t('onav.settings'), icon: 'settings' },
  ];

  // تنقّل سفلي على الجوال للأدوار كثيرة الاستخدام: المعلّم ووليّ الأمر (بقية الأدوار: درج + إجراءات سريعة)
  const bottomNav = user.role === 'TEACHER' && moduleEnabled(md, 'education')
    ? [
        { href: base, label: t('bn.home'), icon: 'home' as const },
        { href: `${base}/education/my-halaqat`, label: t('onav.myHalaqat'), icon: 'education' as const },
        { href: `${base}/education/attendance`, label: t('td.attendance'), icon: 'users' as const },
        { href: `${base}/education/memorization`, label: t('td.memorization'), icon: 'knowledge' as const },
      ]
    : isGuardian && !canViewEducation(r)
      ? [
          { href: base, label: t('bn.home'), icon: 'home' as const },
          { href: `${base}/guardian`, label: t('bn.children'), icon: 'users' as const },
          { href: `${base}/notifications`, label: t('bn.alerts'), icon: 'notifications' as const },
        ]
      : user.role === 'STUDENT'
        ? [
            { href: base, label: t('bn.home'), icon: 'home' as const },
            ...(moduleEnabled(md, 'events') ? [{ href: `${base}/events`, label: t('onav.events'), icon: 'events' as const }] : []),
            { href: `${base}/messages`, label: t('onav.messages'), icon: 'messages' as const },
            { href: `${base}/notifications`, label: t('bn.alerts'), icon: 'notifications' as const },
          ]
        : undefined;

  return (
    <OrgShell
      org={{ name: org.name, slug: org.slug, type: org.type, uiTheme: org.uiTheme, brandColor: org.brandColor, brandAccent: org.brandAccent, logoUrl: org.logoUrl }}
      user={{ name: user.name, role: user.role, email: user.email, avatarUrl: user.avatarUrl, jobTitle: user.jobTitle }}
      nav={nav}
      inbox={inbox}
      assistant={{ show: canUseAssistant(r) && moduleEnabled(md, 'assistant'), ready: isAssistantConfigured() }}
      demo={isDemo}
      bottomNav={bottomNav ? { items: bottomNav, label: t('bn.label'), more: t('bn.more') } : undefined}
    >
      {isDemo && (
        <div className="org-demo-banner" role="status">
          <span className="org-demo-dot" aria-hidden="true" />
          {t('demo.banner')}
        </div>
      )}
      {children}
    </OrgShell>
  );
}
