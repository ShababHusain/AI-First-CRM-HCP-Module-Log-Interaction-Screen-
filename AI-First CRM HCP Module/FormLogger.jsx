import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createInteraction } from '../store/interactionSlice';

const st = {
  wrap: { padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' },
  group: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: {
    fontSize: '11px', fontWeight: 600, letterSpacing: '0.07em',
    color: 'var(--text-muted)', textTransform: 'uppercase',
  },
  input: {
    background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
    color: 'var(--text)', padding: '11px 14px', fontSize: '14px', width: '100%', outline: 'none',
    transition: 'border-color 0.2s',
  },
  select: {
    background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
    color: 'var(--text)', padding: '11px 14px', fontSize: '14px', width: '100%', outline: 'none',
    cursor: 'pointer',
  },
  textarea: {
    background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
    color: 'var(--text)', padding: '11px 14px', fontSize: '14px', width: '100%', outline: 'none',
    resize: 'vertical', minHeight: '110px', transition: 'border-color 0.2s', fontFamily: 'var(--font)',
  },
  tags: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' },
  tag: (active) => ({
    background: active ? 'var(--primary-glow)' : 'var(--bg-input)',
    border: `1px solid ${active ? 'var(--border-focus)' : 'var(--border)'}`,
    borderRadius: '6px', padding: '5px 12px', fontSize: '12px',
    color: active ? 'var(--primary)' : 'var(--text-muted)',
    cursor: 'pointer', userSelect: 'none', transition: 'all 0.15s',
  }),
  btn: (disabled) => ({
    background: disabled ? 'var(--border)' : 'var(--primary)',
    border: 'none', borderRadius: 'var(--radius)', color: '#fff',
    padding: '13px 28px', fontSize: '14px', fontWeight: 700,
    alignSelf: 'flex-end', letterSpacing: '0.01em',
    cursor: disabled ? 'not-allowed' : 'pointer', transition: 'background 0.2s',
  }),
  alert: (type) => ({
    background: type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
    border: `1px solid ${type === 'success' ? 'var(--success)' : 'var(--danger)'}`,
    borderRadius: 'var(--radius)', padding: '14px 18px',
    color: type === 'success' ? 'var(--success)' : 'var(--danger)', fontSize: '14px',
  }),
};

const PRODUCTS = ['Keytruda', 'Opdivo', 'Humira', 'Eliquis', 'Jardiance', 'Ozempic', 'Dupixent', 'Entresto'];
const OUTCOMES = ['positive', 'neutral', 'negative'];
const TYPES = [
  { value: 'in-person', label: 'In-Person Visit' },
  { value: 'phone', label: 'Phone Call' },
  { value: 'email', label: 'Email' },
  { value: 'conference', label: 'Conference' },
];

const INIT = {
  rep_name: '',
  interaction_type: 'in-person',
  interaction_date: '',
  products_discussed: [],
  outcome: 'neutral',
  raw_notes: '',
};

export default function FormLogger() {
  const dispatch = useDispatch();
  // Fix: rename selector param to avoid shadowing `st`
  const selected = useSelector((state) => state.hcps.selected);
  const [form, setForm] = useState(INIT);
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleProduct = (p) => {
    setForm((f) => ({
      ...f,
      products_discussed: f.products_discussed.includes(p)
        ? f.products_discussed.filter((x) => x !== p)
        : [...f.products_discussed, p],
    }));
  };

  const handleSubmit = async () => {
    if (!selected) {
      setStatus({ type: 'error', msg: 'Please select an HCP first.' });
      return;
    }
    if (!form.raw_notes.trim()) {
      setStatus({ type: 'error', msg: 'Interaction notes are required.' });
      return;
    }

    // Fix: datetime-local gives "2025-06-01T14:30" without timezone.
    // Convert to a proper UTC ISO string so backend fromisoformat() works.
    let isoDate = new Date().toISOString();
    if (form.interaction_date) {
      const parsed = new Date(form.interaction_date);
      if (!isNaN(parsed.getTime())) {
        isoDate = parsed.toISOString();
      }
    }

    const payload = {
      ...form,
      hcp_id: selected.id,
      interaction_date: isoDate,
    };

    setSubmitting(true);
    setStatus(null);
    const res = await dispatch(createInteraction(payload));
    setSubmitting(false);

    if (res.meta.requestStatus === 'fulfilled') {
      setStatus({ type: 'success', msg: `✓ Interaction logged (ID: ${res.payload.id})` });
      setForm(INIT);
    } else {
      const detail = res.error?.message || 'Failed to log interaction.';
      setStatus({ type: 'error', msg: detail });
    }
  };

  const focus = (e) => (e.target.style.borderColor = 'var(--border-focus)');
  const blur = (e) => (e.target.style.borderColor = 'var(--border)');

  return (
    <div style={st.wrap}>
      <div style={st.grid}>
        <div style={st.group}>
          <label style={st.label}>Rep Name</label>
          <input
            style={st.input} placeholder="Your name"
            value={form.rep_name}
            onChange={(e) => setForm({ ...form, rep_name: e.target.value })}
            onFocus={focus} onBlur={blur}
          />
        </div>
        <div style={st.group}>
          <label style={st.label}>Interaction Type</label>
          <select
            style={st.select}
            value={form.interaction_type}
            onChange={(e) => setForm({ ...form, interaction_type: e.target.value })}
          >
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div style={st.group}>
          <label style={st.label}>Date &amp; Time</label>
          <input
            style={st.input} type="datetime-local"
            value={form.interaction_date}
            onChange={(e) => setForm({ ...form, interaction_date: e.target.value })}
            onFocus={focus} onBlur={blur}
          />
        </div>
        <div style={st.group}>
          <label style={st.label}>Outcome</label>
          <select
            style={st.select}
            value={form.outcome}
            onChange={(e) => setForm({ ...form, outcome: e.target.value })}
          >
            {OUTCOMES.map((o) => (
              <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={st.group}>
        <label style={st.label}>Products Discussed</label>
        <div style={st.tags}>
          {PRODUCTS.map((p) => (
            <span
              key={p}
              style={st.tag(form.products_discussed.includes(p))}
              onClick={() => toggleProduct(p)}
            >
              {p}
            </span>
          ))}
        </div>
      </div>

      <div style={st.group}>
        <label style={st.label}>Interaction Notes *</label>
        <textarea
          style={st.textarea}
          placeholder="Describe the interaction — key discussion points, objections, HCP receptiveness, next steps…"
          value={form.raw_notes}
          onChange={(e) => setForm({ ...form, raw_notes: e.target.value })}
          onFocus={focus} onBlur={blur}
        />
      </div>

      {status && <div style={st.alert(status.type)}>{status.msg}</div>}

      <button style={st.btn(submitting)} onClick={handleSubmit} disabled={submitting}>
        {submitting ? 'Logging…' : 'Log Interaction →'}
      </button>
    </div>
  );
}
