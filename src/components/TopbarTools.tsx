'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { InboxMessage, InboxNotification } from '@/lib/inbox';
import LangToggle from '@/components/LangToggle';
import Icon from '@/components/Icon';
import { useT } from '@/lib/i18n/LocaleProvider';
import { orgKey } from '@/lib/i18n/dictionaries';

export interface SearchItem {
  label: string;
  href: string;
  section?: string;
}

interface Props {
  searchItems: SearchItem[];
  messages: InboxMessage[];
  notifications: InboxNotification[];
  storageKey: string; // للفصل بين الجهة والأدمن في تتبّع «المقروء»
  orgType?: string | null; // لمصطلحات حسب نوع الجهة (مركز/مؤسسة)
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'الآن';
  if (m < 60) return `منذ ${m} دقيقة`;
  const h = Math.floor(m / 60);
  if (h < 24) return `منذ ${h} ساعة`;
  const d = Math.floor(h / 24);
  if (d < 30) return `منذ ${d} يوم`;
  return new Date(iso).toLocaleDateString('ar-u-nu-latn');
}

type Panel = 'search' | 'messages' | 'notif' | null;

const NOTIF_ICON: Record<string, string> = {
  member: 'users', announcement: 'announcement', task: 'completed',
  request: 'notes', donation: 'heart', student: 'students',
};

export default function TopbarTools({ searchItems, messages, notifications, storageKey, orgType }: Props) {
  const router = useRouter();
  const t = useT();
  const [panel, setPanel] = useState<Panel>(null);
  const [q, setQ] = useState('');
  const [seenMsg, setSeenMsg] = useState(0);
  const [seenNotif, setSeenNotif] = useState(0);
  // الجوال: البحث أيقونة تتمدّد فوق صف الشريط عند الطلب (على الشاشات الأوسع يبقى الحقل ظاهرًا)
  const [searchOpen, setSearchOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        setSeenMsg(Number(localStorage.getItem(`${storageKey}_seen_msg`)) || 0);
        setSeenNotif(Number(localStorage.getItem(`${storageKey}_seen_notif`)) || 0);
      } catch {
        /* تجاهل */
      }
    });
    return () => cancelAnimationFrame(id);
  }, [storageKey]);

  // إغلاق عند النقر خارج المكوّن
  useEffect(() => {
    if (!panel) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) { setPanel(null); setSearchOpen(false); }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [panel]);

  const results = useMemo(() => {
    const term = q.trim();
    if (!term) return [];
    return searchItems.filter((it) => it.label.includes(term)).slice(0, 8);
  }, [q, searchItems]);

  const unreadMsg = messages.filter((m) => new Date(m.time).getTime() > seenMsg).length;
  const unreadNotif = notifications.filter((n) => new Date(n.time).getTime() > seenNotif).length;

  function openMessages() {
    setPanel((p) => (p === 'messages' ? null : 'messages'));
    const now = Date.now();
    setSeenMsg(now);
    try { localStorage.setItem(`${storageKey}_seen_msg`, String(now)); } catch { /* */ }
  }
  function openNotif() {
    setPanel((p) => (p === 'notif' ? null : 'notif'));
    const now = Date.now();
    setSeenNotif(now);
    try { localStorage.setItem(`${storageKey}_seen_notif`, String(now)); } catch { /* */ }
  }
  function go(href: string) {
    setPanel(null);
    setSearchOpen(false);
    setQ('');
    router.push(href);
  }
  function openSearch() {
    setSearchOpen(true);
    setPanel('search');
    requestAnimationFrame(() => inputRef.current?.focus());
  }
  function closeSearch() {
    setSearchOpen(false);
    setPanel(null);
    setQ('');
    searchToggleRef.current?.focus();
  }

  return (
    <div className="tbt" ref={wrapRef}>
      {/* البحث */}
      <button
        type="button" ref={searchToggleRef} className="tbt-btn tbt-search-toggle" onClick={openSearch}
        aria-label={t(orgKey('tb.search', orgType))} aria-expanded={searchOpen}
      >
        <Icon name="search" size={20} />
      </button>
      <div className={`tbt-search ${panel === 'search' && results.length ? 'is-open' : ''}${searchOpen ? ' is-expanded' : ''}`}
        onBlur={(e) => {
          // Tab إلى عنصر خارج البحث الممتد: يُغلق كي لا يبقى التركيز على أدوات متوارية تحته
          const to = e.relatedTarget as Node | null;
          if (searchOpen && to && !e.currentTarget.contains(to)) setSearchOpen(false);
        }}
      >
        <Icon name="search" size={16} className="tbt-search-ic" />
        <input
          ref={inputRef}
          type="search"
          value={q}
          placeholder={t(orgKey('tb.search', orgType))}
          onChange={(e) => { setQ(e.target.value); setPanel('search'); }}
          onFocus={() => setPanel('search')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) go(results[0].href);
            else if (e.key === 'Escape' && searchOpen) closeSearch();
          }}
          aria-label={t(orgKey('tb.search', orgType))}
        />
        <button type="button" className="tbt-search-close" onClick={closeSearch} aria-label={t('shell.cancel')}>
          <Icon name="close" size={18} />
        </button>
        {panel === 'search' && q.trim() && (
          <div className="tbt-drop tbt-results">
            {results.length ? (
              results.map((r) => (
                <button key={r.href} className="tbt-result" onClick={() => go(r.href)}>
                  <span>{r.label}</span>
                  {r.section && <span className="tbt-result-sec">{r.section}</span>}
                </button>
              ))
            ) : (
              <div className="tbt-empty">{t('tb.noResults')} «{q.trim()}»</div>
            )}
          </div>
        )}
      </div>

      {/* الرسائل */}
      <div className="tbt-slot">
        <button className="tbt-btn" onClick={openMessages} aria-label={t('tb.messages')} aria-expanded={panel === 'messages'}>
          <Icon name="messages" size={20} />
          {unreadMsg > 0 && <span className="tbt-dot"><span className="num-glyph">{unreadMsg}</span></span>}
        </button>
        {panel === 'messages' && (
          <div className="tbt-drop tbt-inbox">
            <div className="tbt-inbox-head">{t('tb.messages')}</div>
            {messages.length ? messages.map((m) => (
              <div key={m.id} className="tbt-msg">
                <div className="tbt-msg-top"><span className="tbt-msg-title">{m.pinned && <Icon name="pin" size={16} />}{m.title}</span><span className="tbt-time">{timeAgo(m.time)}</span></div>
                <p className="tbt-msg-body">{m.body}</p>
              </div>
            )) : <div className="tbt-empty">{t('tb.noMessages')}</div>}
          </div>
        )}
      </div>

      {/* الجرس */}
      <div className="tbt-slot">
        <button className="tbt-btn" onClick={openNotif} aria-label={t('tb.notifications')} aria-expanded={panel === 'notif'}>
          <Icon name="notifications" size={20} />
          {unreadNotif > 0 && <span className="tbt-dot"><span className="num-glyph">{unreadNotif}</span></span>}
        </button>
        {panel === 'notif' && (
          <div className="tbt-drop tbt-inbox">
            <div className="tbt-inbox-head">{t('tb.notifications')}</div>
            {notifications.length ? notifications.map((n) => (
              <div key={n.id} className="tbt-notif">
                <span className={`tbt-notif-ic ${n.type}`}><Icon name={NOTIF_ICON[n.type] ?? 'announcement'} size={16} /></span>
                <div className="tbt-notif-tx"><span>{n.title}</span><span className="tbt-time">{timeAgo(n.time)}</span></div>
              </div>
            )) : <div className="tbt-empty">{t('tb.noNotifications')}</div>}
          </div>
        )}
      </div>

      <LangToggle />
    </div>
  );
}
