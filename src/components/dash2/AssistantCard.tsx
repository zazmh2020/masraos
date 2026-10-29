'use client';

import Icon from '@/components/Icon';

/** بطاقة «مساعد مسرى» في الرئيسية: تفتح لوحة المساعد نفسها (OrgAssistantFab) — لا مسار جديد ولا صلاحية جديدة. */
export default function AssistantCard({ title, greeting, suggestions, placeholder }: {
  title: string; greeting: string; suggestions: { icon: string; label: string }[]; placeholder: string;
}) {
  const open = () => window.dispatchEvent(new Event('masra:assistant-open'));
  return (
    <section className="hx-card hx-assist">
      <header className="hx-hd"><h2><Icon name="assistant" size={22} className="hx-spark" />{title}</h2></header>
      <p className="hx-bubble">{greeting}</p>
      <div className="hx-sugg">{suggestions.map((s) => <button key={s.label} type="button" onClick={open}><Icon name={s.icon} size={18} />{s.label}</button>)}</div>
      <button type="button" className="hx-ask" onClick={open}><span>{placeholder}</span><span className="hx-send" aria-hidden="true"><Icon name="send" size={18} /></span></button>
    </section>
  );
}
