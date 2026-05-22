import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchInteractions } from '../store/interactionSlice';

// Fix: renamed style object from `s` to `il` to avoid shadowing the Redux
// selector arrow-function parameter `s` used in useSelector calls below.
const il = {
  wrap: { padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  title: {
    fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.07em',
  },
  card: {
    background: 'var(--bg-input)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: '16px',
    display: 'flex', flexDirection: 'column', gap: '8px', transition: 'border-color 0.2s',
  },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' },
  badges: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
  typeTag: (type) => ({
    fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
    background:
      type === 'in-person' ? 'rgba(59,130,246,0.15)'
      : type === 'phone' ? 'rgba(16,185,129,0.15)'
      : type === 'conference' ? 'rgba(139,92,246,0.15)'
      : 'rgba(245,158,11,0.15)',
    color:
      type === 'in-person' ? 'var(--primary)'
      : type === 'phone' ? 'var(--success)'
      : type === 'conference' ? '#a78bfa'
      : 'var(--warning)',
    border: `1px solid ${
      type === 'in-person' ? 'rgba(59,130,246,0.3)'
      : type === 'phone' ? 'rgba(16,185,129,0.3)'
      : type === 'conference' ? 'rgba(139,92,246,0.3)'
      : 'rgba(245,158,11,0.3)'
    }`,
  }),
  outcomeTag: (o) => ({
    fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
    background:
      o === 'positive' ? 'rgba(16,185,129,0.15)'
      : o === 'negative' ? 'rgba(239,68,68,0.15)'
      : 'rgba(100,116,139,0.15)',
    color:
      o === 'positive' ? 'var(--success)'
      : o === 'negative' ? 'var(--danger)'
      : 'var(--text-muted)',
    border: `1px solid ${
      o === 'positive' ? 'rgba(16,185,129,0.3)'
      : o === 'negative' ? 'rgba(239,68,68,0.3)'
      : 'var(--border)'
    }`,
  }),
  summary: { fontSize: '13px', color: 'var(--text-dim)', lineHeight: '1.55' },
  products: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
  prodTag: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: '6px', padding: '2px 8px', fontSize: '11px', color: 'var(--text-muted)',
  },
  meta: { fontSize: '11px', color: 'var(--text-muted)', display: 'flex', gap: '14px' },
  empty: { textAlign: 'center', color: 'var(--text-muted)', padding: '48px 24px', fontSize: '14px' },
  sentiment: (score) => ({
    width: `${Math.round((score || 0) * 100)}%`,
    height: '3px',
    borderRadius: '2px',
    background:
      score >= 0.65 ? 'var(--success)'
      : score >= 0.35 ? 'var(--warning)'
      : 'var(--danger)',
  }),
  sentimentBar: {
    background: 'var(--bg-card)', borderRadius: '2px', height: '3px', overflow: 'hidden',
  },
};

function formatDate(dateStr) {
  if (!dateStr) return 'No date';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  } catch {
    return 'Invalid date';
  }
}

export default function InteractionList() {
  const dispatch = useDispatch();
  // Fix: use `state` as selector param, not `s` which shadowed the style object
  const selected = useSelector((state) => state.hcps.selected);
  const { list, loading } = useSelector((state) => state.interactions);

  useEffect(() => {
    if (selected) dispatch(fetchInteractions(selected.id));
  }, [selected, dispatch]);

  if (!selected) {
    return <div style={il.empty}>Select an HCP above to view their interaction history.</div>;
  }
  if (loading) {
    return <div style={il.empty}>Loading interactions…</div>;
  }
  if (list.length === 0) {
    return <div style={il.empty}>No interactions logged yet for <strong>{selected.name}</strong>.</div>;
  }

  return (
    <div style={il.wrap}>
      <div style={il.header}>
        <span style={il.title}>Interaction History — {selected.name}</span>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{list.length} record{list.length !== 1 ? 's' : ''}</span>
      </div>

      {list.map((item) => (
        <div
          key={item.id}
          style={il.card}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--border-focus)')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
        >
          <div style={il.cardTop}>
            <div style={il.badges}>
              {item.interaction_type && (
                <span style={il.typeTag(item.interaction_type)}>{item.interaction_type}</span>
              )}
              {item.outcome && (
                <span style={il.outcomeTag(item.outcome)}>{item.outcome}</span>
              )}
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              {formatDate(item.interaction_date)}
            </span>
          </div>

          {item.summary && <div style={il.summary}>{item.summary}</div>}

          {Array.isArray(item.products_discussed) && item.products_discussed.length > 0 && (
            <div style={il.products}>
              {item.products_discussed.map((p) => (
                <span key={p} style={il.prodTag}>{p}</span>
              ))}
            </div>
          )}

          {typeof item.sentiment_score === 'number' && (
            <div title={`Sentiment: ${Math.round(item.sentiment_score * 100)}%`}>
              <div style={il.sentimentBar}>
                <div style={il.sentiment(item.sentiment_score)} />
              </div>
            </div>
          )}

          <div style={il.meta}>
            {item.rep_name && <span>Rep: {item.rep_name}</span>}
            <span>ID: #{item.id}</span>
            {Array.isArray(item.action_items) && item.action_items.length > 0 && (
              <span>{item.action_items.length} action item{item.action_items.length !== 1 ? 's' : ''}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
