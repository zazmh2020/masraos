/** مفتاح الجلسة لشاشة التحميل الأولى (تظهر مرة واحدة في جلسة المتصفح). */
export const SPLASH_KEY = 'masra_splash_seen';

// يُحقن في <head> التخطيط الجذري فيعمل أثناء تحليل الصفحة قبل رسم الشاشة: إن ظهرت الشاشة
// في هذه الجلسة تُخفى فورًا بلا وميض. لا يوضع داخل مكوّن صفحة: React لا ينفّذ <script>
// يُرسم على العميل (التنقل بين الصفحات) ويُطلق تحذيرًا في الطرفية.
export const splashSeenScript = `try{if(sessionStorage.getItem('${SPLASH_KEY}')==='1')document.documentElement.classList.add('splash-seen')}catch(e){}`;
