import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHCPs, selectHCP, createHCP } from '../store/hcpSlice';

const styles = {
  wrap: { padding: '24px', borderBottom: '1px solid var(--border)' },
  label: {
    fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em',
    color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '10px', display: 'block',
  },
  row: { display: 'flex', gap: '10px' },
  select: {
    flex: 1, background: 'var(--bg-input)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', color: 'var(--text)', padding: '10px 14px',
    fontSize: '14px', outline: 'none', transition: 'border-color 0.2s', cursor: 'pointer',
  },
  btn: {
    background: 'var(--primary)', border: 'none', borderRadius: 'var(--radius)',
    color: '#fff', padding: '10px 18px', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap',
  },
  badge: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    background: 'var(--primary-glow)', border: '1px solid var(--border-focus)',
    borderRadius: '20px', padding: '4px 12px', fontSize: '12px',
    color: 'var(--primary)', marginTop: '10px',
  },
  modal: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
  },
  modalBox: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '28px', width: '420px',
    display: 'flex', flexDirection: 'column', gap: '14px',
  },
  input: {
    background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
    color: 'var(--text)', padding: '10px 14px', fontSize: '14px', width: '100%', outline: 'none',
  },
  modalTitle: { fontSize: '16px', fontWeight: 700, marginBottom: '4px' },
  btnRow: { display: 'flex', gap: '10px', justifyContent: 'flex-end' },
  cancelBtn: {
    background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
    color: 'var(--text-dim)', padding: '10px 18px', fontSize: '13px', fontWeight: 500,
  },
  error: { fontSize: '12px', color: 'var(--danger)', marginTop: '2px' },
};

const EMPTY_FORM = { name: '', specialty: '', institution: '', city: '' };

export default function HCPSelector() {
  const dispatch = useDispatch();
  const { list, selected, loading } = useSelector((st) => st.hcps);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [nameError, setNameError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => { dispatch(fetchHCPs()); }, [dispatch]);

  const handleSelect = (e) => {
    const hcp = list.find((h) => h.id === parseInt(e.target.value, 10));
    dispatch(selectHCP(hcp || null));
  };

  const handleCreate = async () => {
    if (!form.name.trim()) {
      setNameError('Name is required');
      return;
    }
    setNameError('');
    setCreating(true);
    const result = await dispatch(createHCP(form));
    setCreating(false);
    if (result.meta.requestStatus === 'fulfilled') {
      // Fix: auto-select the newly created HCP so user can use it immediately
      dispatch(selectHCP(result.payload));
      setShowModal(false);
      setForm(EMPTY_FORM);
    }
  };

  const handleModalKeyDown = (e) => {
    if (e.key === 'Enter') handleCreate();
    if (e.key === 'Escape') setShowModal(false);
  };

  return (
    <div style={styles.wrap}>
      <span style={styles.label}>Select Healthcare Professional</span>
      <div style={styles.row}>
        <select
          style={styles.select}
          value={selected?.id || ''}
          onChange={handleSelect}
          onFocus={(e) => (e.target.style.borderColor = 'var(--border-focus)')}
          onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
          disabled={loading}
        >
          <option value="">— Choose an HCP —</option>
          {list.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}{h.specialty ? ` · ${h.specialty}` : ''}{h.institution ? ` · ${h.institution}` : ''}
            </option>
          ))}
        </select>
        <button style={styles.btn} onClick={() => setShowModal(true)}>+ New HCP</button>
      </div>

      {selected && (
        <div style={styles.badge}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
          {selected.name}
          {selected.institution ? ` · ${selected.institution}` : ''}
          {selected.city ? ` · ${selected.city}` : ''}
          {' '}
          <span style={{ opacity: 0.6 }}>ID: {selected.id}</span>
        </div>
      )}

      {showModal && (
        <div style={styles.modal} onClick={() => setShowModal(false)}>
          <div style={styles.modalBox} onClick={(e) => e.stopPropagation()} onKeyDown={handleModalKeyDown}>
            <div style={styles.modalTitle}>Add New HCP</div>
            {[
              { field: 'name', placeholder: 'Full Name *', required: true },
              { field: 'specialty', placeholder: 'Specialty (e.g. Oncology)' },
              { field: 'institution', placeholder: 'Hospital / Institution' },
              { field: 'city', placeholder: 'City' },
            ].map(({ field, placeholder }) => (
              <div key={field}>
                <input
                  style={styles.input}
                  placeholder={placeholder}
                  value={form[field]}
                  onChange={(e) => {
                    setForm({ ...form, [field]: e.target.value });
                    if (field === 'name') setNameError('');
                  }}
                  autoFocus={field === 'name'}
                />
                {field === 'name' && nameError && <div style={styles.error}>{nameError}</div>}
              </div>
            ))}
            <div style={styles.btnRow}>
              <button style={styles.cancelBtn} onClick={() => { setShowModal(false); setNameError(''); }}>
                Cancel
              </button>
              <button style={styles.btn} onClick={handleCreate} disabled={creating}>
                {creating ? 'Creating…' : 'Create HCP'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
