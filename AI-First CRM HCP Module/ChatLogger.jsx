import React, { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { sendChatMessage, addUserMessage, clearChat } from '../store/chatSlice';

const st = {
  wrap: { display: 'flex', flexDirection: 'column', height: '520px' },
  feed: {
    flex: 1, overflowY: 'auto', padding: '20px',
    display: 'flex', flexDirection: 'column', gap: '14px',
  },
  bubbleWrap: (role) => ({
    display: 'flex', flexDirection: 'column',
    alignItems: role === 'user' ? 'flex-end' : 'flex-start',
  }),
  bubble: (role) => ({
    maxWidth: '82%',
    background: role === 'user' ? 'var(--primary)' : 'var(--bg-input)',
    border: role === 'assistant' ? '1px solid var(--border)' : 'none',
    borderRadius: role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
    padding: '12px 16px', fontSize: '14px', lineHeight: '1.6', color: 'var(--text)',
    whiteSpace: 'pre-wrap', wordBreak: 'break-word',
  }),
  toolBadge: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)',
    borderRadius: '6px', padding: '2px 8px', fontSize: '11px',
    color: 'var(--accent)', marginTop: '6px',
  },
  inputRow: {
    padding: '14px 20px', borderTop: '1px solid var(--border)',
    display: 'flex', gap: '10px', alignItems: 'center',
  },
  input: {
    flex: 1, background: 'var(--bg-input)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', color: 'var(--text)', padding: '12px 16px',
    fontSize: '14px', outline: 'none', transition: 'border-color 0.2s',
  },
  sendBtn: (disabled) => ({
    background: disabled ? 'var(--border)' : 'var(--primary)',
    border: 'none', borderRadius: 'var(--radius)', color: '#fff',
    padding: '12px 20px', fontWeight: 700, fontSize: '14px', minWidth: '80px',
    cursor: disabled ? 'not-allowed' : 'pointer', transition: 'background 0.2s',
  }),
  clearBtn: {
    background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
    color: 'var(--text-muted)', padding: '12px 14px', fontSize: '13px', cursor: 'pointer',
  },
  empty: {
    flex: 1, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    gap: '16px', color: 'var(--text-muted)', padding: '40px',
  },
  suggestions: { display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '420px' },
  suggestion: {
    background: 'var(--bg-input)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', color: 'var(--text-dim)', padding: '10px 14px',
    fontSize: '13px', cursor: 'pointer', textAlign: 'left',
    transition: 'border-color 0.2s, color 0.2s',
  },
  typing: {
    display: 'flex', gap: '5px', padding: '14px 16px', alignSelf: 'flex-start',
    background: 'var(--bg-input)', border: '1px solid var(--border)',
    borderRadius: '16px 16px 16px 4px',
  },
  dot: (i) => ({
    width: 8, height: 8, borderRadius: '50%', background: 'var(--text-muted)',
    animation: `chatBounce 1.2s ${i * 0.2}s infinite`,
  }),
};

const SUGGESTIONS = [
  'Met Dr. Patel today at Apollo. Discussed Keytruda for lung cancer patients. Very interested, wants samples.',
  'Get the profile for HCP #1',
  'Summarize my interactions with HCP #1',
  'Schedule a follow-up with HCP #1 for 2025-07-01 to review dosing questions.',
  'Edit interaction #1 — change outcome to positive and add Opdivo to products discussed.',
];

export default function ChatLogger() {
  const dispatch = useDispatch();
  // Fix: rename selector param to avoid shadowing the `st` style object
  const { messages, loading } = useSelector((state) => state.chat);
  const selected = useSelector((state) => state.hcps.selected);
  const [input, setInput] = useState('');
  const feedRef = useRef(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const send = (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');

    // Fix: capture history BEFORE dispatching addUserMessage to avoid
    // the optimistic message appearing in the history sent to the backend.
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    dispatch(addUserMessage(msg));
    dispatch(sendChatMessage({ message: msg, history, hcpId: selected?.id }));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div style={st.wrap}>
      <style>{`
        @keyframes chatBounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-8px); }
        }
      `}</style>

      {messages.length === 0 ? (
        <div style={st.empty}>
          <div style={{ fontSize: '32px' }}>🤖</div>
          <div style={{ fontWeight: 600, color: 'var(--text-dim)', fontSize: '15px' }}>
            AI Interaction Assistant
          </div>
          <div style={{ fontSize: '13px', textAlign: 'center', maxWidth: '380px', lineHeight: '1.6' }}>
            Describe your HCP meeting naturally — the agent extracts all structured data and
            logs it automatically. Try a suggestion below:
          </div>
          <div style={st.suggestions}>
            {SUGGESTIONS.map((sug, i) => (
              <button
                key={i}
                style={st.suggestion}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-focus)';
                  e.currentTarget.style.color = 'var(--text)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.color = 'var(--text-dim)';
                }}
                onClick={() => send(sug)}
              >
                "{sug}"
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div ref={feedRef} style={st.feed}>
          {messages.map((m, i) => (
            <div key={i} style={st.bubbleWrap(m.role)}>
              <div style={st.bubble(m.role)}>{m.content}</div>
              {m.tool_used && (
                <div style={st.toolBadge}>⚡ Tool invoked: {m.tool_used}</div>
              )}
            </div>
          ))}
          {loading && (
            <div style={st.typing}>
              {[0, 1, 2].map((i) => <div key={i} style={st.dot(i)} />)}
            </div>
          )}
        </div>
      )}

      <div style={st.inputRow}>
        <input
          style={st.input}
          placeholder={
            selected
              ? `Message about Dr. ${selected.name} (HCP #${selected.id})…`
              : 'Select an HCP first, then start chatting…'
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={(e) => (e.target.style.borderColor = 'var(--border-focus)')}
          onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
          disabled={loading}
        />
        {messages.length > 0 && (
          <button style={st.clearBtn} onClick={() => dispatch(clearChat())} disabled={loading}>
            Clear
          </button>
        )}
        <button style={st.sendBtn(loading || !input.trim())} onClick={() => send()} disabled={loading || !input.trim()}>
          {loading ? '…' : 'Send'}
        </button>
      </div>
    </div>
  );
}
