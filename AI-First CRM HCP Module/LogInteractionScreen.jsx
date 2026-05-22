import React, { useState } from 'react';
import HCPSelector from './HCPSelector';
import FormLogger from './FormLogger';
import ChatLogger from './ChatLogger';
import InteractionList from './InteractionList';

const st = {
  screen: { minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' },
  topbar: {
    background: 'var(--bg-card)', borderBottom: '1px solid var(--border)',
    padding: '0 32px', display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', height: '60px', flexShrink: 0,
  },
  logo: { display: 'flex', alignItems: 'center', gap: '10px' },
  logoMark: {
    width: 32, height: 32, borderRadius: '8px', background: 'var(--primary)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px',
  },
  logoText: { fontWeight: 800, fontSize: '16px', letterSpacing: '-0.02em' },
  logoDim: { color: 'var(--text-muted)', fontWeight: 400 },
  nav: { display: 'flex', gap: '8px' },
  navItem: (active) => ({
    background: active ? 'var(--primary-glow)' : 'transparent',
    border: active ? '1px solid var(--border-focus)' : '1px solid transparent',
    borderRadius: 'var(--radius)', padding: '6px 14px', fontSize: '13px', fontWeight: 500,
    color: active ? 'var(--primary)' : 'var(--text-muted)', cursor: 'pointer',
    transition: 'all 0.15s',
  }),
  // Fix: use `flex: 1` + `overflow: hidden` so the two-column grid doesn't overflow the viewport
  content: {
    flex: 1, display: 'grid', gridTemplateColumns: '1fr 380px',
    overflow: 'hidden',
  },
  mainCol: {
    display: 'flex', flexDirection: 'column',
    borderRight: '1px solid var(--border)', overflow: 'hidden',
  },
  sideCol: {
    display: 'flex', flexDirection: 'column', overflowY: 'auto',
  },
  logCard: {
    margin: '24px', background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', overflow: 'hidden',
    display: 'flex', flexDirection: 'column', flex: 1,
  },
  logCardHeader: {
    background: 'var(--bg-input)', borderBottom: '1px solid var(--border)',
    padding: '0 20px', display: 'flex', flexShrink: 0,
  },
  tab: (active) => ({
    padding: '14px 20px', fontSize: '13px', fontWeight: 600,
    color: active ? 'var(--primary)' : 'var(--text-muted)',
    borderBottom: active ? '2px solid var(--primary)' : '2px solid transparent',
    cursor: 'pointer', background: 'none', border: 'none',
    transition: 'color 0.2s',
  }),
  sideHeader: {
    padding: '20px 24px 12px', borderBottom: '1px solid var(--border)',
    fontSize: '13px', fontWeight: 700, color: 'var(--text)', flexShrink: 0,
  },
  aiInfo: {
    margin: '16px 24px 0', background: 'rgba(6,182,212,0.07)',
    border: '1px solid rgba(6,182,212,0.2)', borderRadius: 'var(--radius)',
    padding: '12px 14px', fontSize: '12px', color: 'var(--accent)', lineHeight: '1.6',
  },
  toolCard: {
    margin: '12px 24px 0', padding: '14px',
    background: 'var(--bg-input)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
  },
  toolName: { fontSize: '12px', color: 'var(--accent)', fontWeight: 600, fontFamily: 'monospace' },
  toolDesc: { fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5', marginTop: '4px' },
};

const TOOLS = [
  { icon: '📝', name: 'log_interaction',       desc: 'Extracts HCP name, products, sentiment & action items from free-form notes via Gemma2-9b' },
  { icon: '✏️', name: 'edit_interaction',      desc: 'Merges natural language edit instructions with existing records using the LLM' },
  { icon: '👤', name: 'get_hcp_profile',       desc: 'Retrieves full HCP profile with engagement score and 10 most recent interactions' },
  { icon: '📊', name: 'summarize_interactions',desc: 'Generates executive AI narrative of interaction trends using llama-3.3-70b-versatile' },
  { icon: '🗓️', name: 'schedule_follow_up',   desc: 'Creates follow-up task records linked to an HCP and optional interaction' },
];

export default function LogInteractionScreen() {
  const [tab, setTab] = useState('chat');  // 'chat' | 'form'
  const [page, setPage] = useState('log'); // 'log' | 'history'

  return (
    <div style={st.screen}>
      {/* ── Top Bar ── */}
      <div style={st.topbar}>
        <div style={st.logo}>
          <div style={st.logoMark}>💊</div>
          <span style={st.logoText}>HCP<span style={st.logoDim}>·CRM</span></span>
        </div>
        <div style={st.nav}>
          <button style={st.navItem(page === 'log')}     onClick={() => setPage('log')}>Log Interaction</button>
          <button style={st.navItem(page === 'history')} onClick={() => setPage('history')}>History</button>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Powered by <span style={{ color: 'var(--primary)' }}>Gemma2-9b-it</span>
          {' · '}
          <span style={{ color: 'var(--accent)' }}>LangGraph</span>
        </div>
      </div>

      {/* ── HCP Selector (always visible) ── */}
      <HCPSelector />

      {/* ── Main Two-Column Layout ── */}
      <div style={st.content}>
        {/* Left column */}
        <div style={st.mainCol}>
          {page === 'log' ? (
            <div style={st.logCard}>
              <div style={st.logCardHeader}>
                <button style={st.tab(tab === 'chat')} onClick={() => setTab('chat')}>🤖 AI Chat</button>
                <button style={st.tab(tab === 'form')} onClick={() => setTab('form')}>📋 Structured Form</button>
              </div>
              {tab === 'chat' ? <ChatLogger /> : <FormLogger />}
            </div>
          ) : (
            <div style={{
              margin: '24px', background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)', overflow: 'auto', flex: 1,
            }}>
              <InteractionList />
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div style={st.sideCol}>
          <div style={st.sideHeader}>🤖 LangGraph Agent Tools</div>
          <div style={st.aiInfo}>
            The agent uses <strong>gemma2-9b-it</strong> via Groq for entity extraction and
            tool selection. <strong>llama-3.3-70b-versatile</strong> is used for richer summaries.
          </div>
          {TOOLS.map((t) => (
            <div key={t.name} style={st.toolCard}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px' }}>{t.icon}</span>
                <span style={st.toolName}>{t.name}</span>
              </div>
              <div style={st.toolDesc}>{t.desc}</div>
            </div>
          ))}
          <div style={{ height: '24px' }} />
        </div>
      </div>
    </div>
  );
}
