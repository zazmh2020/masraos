import { NextResponse } from 'next/server';
import { getVerifiedSession } from '@/lib/session-guard';
import { tenantDestination } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * مدخل «تسجيل الدخول» المختصر (أيقونة شريط الجوال):
 * - بلا جلسة صالحة ← صفحة تسجيل الدخول.
 * - بجلسة صالحة (مستخدم نشط، sessionVersion مطابق، مؤسسة نشطة) ← وجهته حسب الدور:
 *   لوحة المالك أو مساحة مؤسسته — بنفس منطق مسار الدخول نفسه.
 * لا يغيّر أي حالة؛ قراءة الجلسة فقط.
 */
export async function GET(request: Request) {
  const host = request.headers.get('host') ?? new URL(request.url).host;
  const proto = new URL(request.url).protocol;
  const session = await getVerifiedSession();
  const target = session
    ? tenantDestination(host, proto, session.role, session.organizationSlug)
    : `${proto}//${host}/login`;
  return NextResponse.redirect(target, { status: 303, headers: { 'Cache-Control': 'no-store' } });
}
