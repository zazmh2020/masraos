/**
 * قيم الهوية الرسمية للسياقات التي لا تقرأ متغيرات CSS فقط:
 * رسائل البريد، manifest، لون شريط المتصفح، رموز QR والباركود، ومنتقي اللون.
 * في الواجهة استخدم متغيرات src/styles/colors.css. التطابق بينهما يفحصه color-guard.test.ts.
 */
export const BRAND_COLORS = {
  primary: '#61428C',
  deep: '#1B0140',
  support: '#AE8FD9',
  soft: '#D3B3F2',
  ink: '#1A1126',
  subtle: '#F8F5FF',
  white: '#FFFFFF',
  offWhite: '#FAF7FE',
  lightGray: '#F0F5F9',
  gray: '#94A3B8',
  charcoal: '#334155',
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',
} as const;
