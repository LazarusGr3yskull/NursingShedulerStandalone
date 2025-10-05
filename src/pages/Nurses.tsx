import React, { useState } from 'react';
import { Nurse } from '../engine/types';
import { ROLES, UNITS, CERTIFICATES } from '../engine/constants';

const AVAILABLE_QUALIFICATIONS = [
  'BLS',
  'ACLS',
  'PALS',
  'Notfall',
  'Intensiv',
  'OP',
  'Anästhesie',
  'Kardiologie',
  'Neurologie',
  'Onkologie',
  'Pädiatrie',
  'Geriatrie',
  'Psychiatrie',
  'Management',
  'Leitung',
  'BWL',
  'Büro',
  'SAP',
  'Reinigung',
  'Wäsche',
  'Küche',
  'Transport',
  'Sicherheit',
  'Hygiene',
  'Qualitätsmanagement',
  'Fortbildung',
  'Mentoring',
  'Schulung',
  'Dokumentation',
  'Medikation',
  'Wundversorgung',
  'Katheter',
  'Infusion',
  'Injektion',
  'Blutentnahme',
  'EKG',
  'Monitoring',
  'Beatmung',
  'Dialyse',
  'Chemotherapie',
  'Strahlentherapie',
  'Physiotherapie',
  'Ergotherapie',
  'Logopädie',
  'Sozialdienst',
  'Seelsorge',
  'Palliativ',
  'Hospiz',
  'Ambulant',
  'Stationär',
  'Tagesklinik',
  'Notaufnahme',
  'OP-Saal',
  'Intensivstation',
  'Kardiologie',
  'Neurologie',
  'Onkologie',
  'Pädiatrie',
  'Geriatrie',
  'Psychiatrie'
];

interface NursesPageProps {
  nurses: Nurse[];
  setNurses: (nurses: Nurse[]) => void;
}

export default function NursesPage({ nurses, setNurses }: NursesPageProps) {
  const [editingNurse, setEditingNurse] = useState<Nurse | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const addNurse = (nurse: Nurse) => {
    setNurses([...nurses, { ...nurse, timestamp: new Date().toISOString() }]);
    setShowAddForm(false);
  };

  const updateNurse = (updatedNurse: Nurse) => {
    setNurses(nurses.map(n => n.email === updatedNurse.email ? updatedNurse : n));
    setEditingNurse(null);
  };

  const deleteNurse = (email: string) => {
    if (confirm('Pflegekraft wirklich löschen?')) {
      setNurses(nurses.filter(n => n.email !== email));
    }
  };

  const toggleActive = (email: string) => {
    setNurses(nurses.map(n => 
      n.email === email ? { ...n, active: !n.active } : n
    ));
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <div className="app-card" style={{ marginBottom: '24px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px'
        }}>
          <h2 style={{ 
            margin: 0, 
            fontSize: 'var(--text-2xl)', 
            fontWeight: '600',
            color: 'var(--fg)'
          }}>
            👥 Pflegekräfte verwalten
          </h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={() => setShowAddForm(true)}
              className="app-btn app-btn--primary"
              style={{
                fontSize: 'var(--text-sm)',
                fontWeight: '500'
              }}
            >
              ➕ Hinzufügen
            </button>
            <button
              onClick={() => {
                // Demo-Daten laden
                const demoNurses = generateDemoNurses();
                setNurses([...nurses, ...demoNurses]);
              }}
              style={{
                background: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#fff',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              🎲 Demo laden
            </button>
          </div>
        </div>

        <div style={{
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(12, 1fr)',
            gap: '1px',
            background: 'rgba(255,255,255,0.1)',
            padding: '12px',
            fontSize: '12px',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            <div>E-Mail</div>
            <div>Name</div>
            <div>Rolle</div>
            <div>Unit</div>
            <div>Skills</div>
            <div>Std/Woche</div>
            <div>Ruhezeit</div>
            <div>Flags</div>
            <div>Zertifikate</div>
            <div>Status</div>
            <div>Erstellt</div>
            <div>Aktionen</div>
          </div>

          {nurses.map((nurse, index) => (
            <div
              key={nurse.email}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(12, 1fr)',
                gap: '1px',
                background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
                padding: '12px',
                fontSize: '14px',
                alignItems: 'center'
              }}
            >
              <div style={{ fontWeight: '500' }}>{nurse.email}</div>
              <div>{nurse.name}</div>
              <div style={{
                background: 'rgba(255,255,255,0.1)',
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '12px',
                textAlign: 'center'
              }}>
                {nurse.role}
              </div>
              <div>{nurse.unit}</div>
              <div style={{ fontSize: '12px' }}>
                {nurse.qualifications.slice(0, 2).join(', ')}
                {nurse.qualifications.length > 2 && '...'}
              </div>
              <div>
                {nurse.desired_weekly_hours || 0}h / {nurse.max_weekly_hours || '∞'}h
              </div>
              <div>{nurse.min_rest_hours || 12}h</div>
              <div style={{ fontSize: '12px' }}>
                {nurse.saturday_off && 'Sa✗ '}
                {nurse.only_fd && 'Nur FD '}
                {nurse.max_sd_per_month && `Max SD:${nurse.max_sd_per_month}`}
              </div>
              <div style={{ fontSize: '12px' }}>
                {nurse.cert_BLS_until && 'BLS '}
                {nurse.cert_ACLS_until && 'ACLS '}
              </div>
              <div>
                <span style={{
                  background: nurse.active ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                  color: nurse.active ? '#22c55e' : '#ef4444',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: '500'
                }}>
                  {nurse.active ? 'Aktiv' : 'Inaktiv'}
                </span>
              </div>
              <div style={{ fontSize: '12px', opacity: 0.7 }}>
                {nurse.timestamp ? new Date(nurse.timestamp).toLocaleDateString('de-DE') : '-'}
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  onClick={() => setEditingNurse(nurse)}
                  style={{
                    background: 'rgba(59,130,246,0.2)',
                    border: '1px solid rgba(59,130,246,0.3)',
                    color: '#3b82f6',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  ✏️
                </button>
                <button
                  onClick={() => toggleActive(nurse.email)}
                  style={{
                    background: nurse.active ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)',
                    border: nurse.active ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(34,197,94,0.3)',
                    color: nurse.active ? '#ef4444' : '#22c55e',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  {nurse.active ? '⏸️' : '▶️'}
                </button>
                <button
                  onClick={() => deleteNurse(nurse.email)}
                  style={{
                    background: 'rgba(239,68,68,0.2)',
                    border: '1px solid rgba(239,68,68,0.3)',
                    color: '#ef4444',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}

          {nurses.length === 0 && (
            <div style={{
              padding: '48px',
              textAlign: 'center',
              opacity: 0.6
            }}>
              Keine Pflegekräfte vorhanden. Klicken Sie auf "Hinzufügen" oder "Demo laden".
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Form */}
      {(showAddForm || editingNurse) && (
        <NurseForm
          nurse={editingNurse || createEmptyNurse()}
          onSave={editingNurse ? updateNurse : addNurse}
          onCancel={() => {
            setShowAddForm(false);
            setEditingNurse(null);
          }}
        />
      )}
    </div>
  );
}

function NurseForm({ 
  nurse, 
  onSave, 
  onCancel 
}: { 
  nurse: Nurse; 
  onSave: (nurse: Nurse) => void; 
  onCancel: () => void; 
}) {
  const [formData, setFormData] = useState<Nurse>(nurse);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'rgba(255,255,255,0.95)',
        color: '#333',
        borderRadius: '16px',
        padding: '24px',
        maxWidth: '600px',
        width: '90%',
        maxHeight: '80vh',
        overflow: 'auto'
      }}>
        <h3 style={{ margin: '0 0 24px 0', color: '#333' }}>
          {nurse.email ? 'Pflegekraft bearbeiten' : 'Neue Pflegekraft'}
        </h3>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                E-Mail *
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Rolle *
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                required
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              >
                {ROLES.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Unit *
              </label>
              <input
                type="text"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
              Qualifikationen
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
              {formData.qualifications.map((qual, index) => (
                <span
                  key={index}
                  style={{
                    background: '#6a0dad',
                    color: '#fff',
                    padding: '4px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {qual}
                  <button
                    type="button"
                    onClick={() => setFormData({
                      ...formData,
                      qualifications: formData.qualifications.filter((_, i) => i !== index)
                    })}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#fff',
                      cursor: 'pointer',
                      fontSize: '14px',
                      padding: '0',
                      marginLeft: '4px'
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value && !formData.qualifications.includes(e.target.value)) {
                  setFormData({
                    ...formData,
                    qualifications: [...formData.qualifications, e.target.value]
                  });
                }
                e.target.value = '';
              }}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="">Qualifikation hinzufügen...</option>
              {AVAILABLE_QUALIFICATIONS.filter(q => !formData.qualifications.includes(q)).map(qual => (
                <option key={qual} value={qual}>{qual}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Gewünschte Wochenstunden
              </label>
              <input
                type="number"
                value={formData.desired_weekly_hours || ''}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  desired_weekly_hours: e.target.value ? Number(e.target.value) : undefined 
                })}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Max. Wochenstunden
              </label>
              <input
                type="number"
                value={formData.max_weekly_hours || ''}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  max_weekly_hours: e.target.value ? Number(e.target.value) : undefined 
                })}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={formData.saturday_off}
                onChange={(e) => setFormData({ ...formData, saturday_off: e.target.checked })}
              />
              Samstags frei
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={formData.only_fd}
                onChange={(e) => setFormData({ ...formData, only_fd: e.target.checked })}
              />
              Nur Frühdienst
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
              />
              Aktiv
            </label>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onCancel}
              style={{
                background: 'transparent',
                border: '1px solid #ddd',
                color: '#666',
                padding: '8px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              Abbrechen
            </button>
            <button
              type="submit"
              style={{
                background: '#6a0dad',
                border: 'none',
                color: '#fff',
                padding: '8px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              Speichern
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function createEmptyNurse(): Nurse {
  return {
    email: '',
    name: '',
    role: 'PFK',
    unit: '',
    qualifications: [],
    desired_weekly_hours: undefined,
    max_weekly_hours: undefined,
    min_rest_hours: 12,
    max_night_shifts_week: 999,
    max_consecutive_days: 7,
    preferred_shift_types: [],
    preferred_units: [],
    office_from: undefined,
    saturday_off: false,
    only_fd: false,
    max_sd_per_month: undefined,
    cert_BLS_until: undefined,
    cert_ACLS_until: undefined,
    active: true,
    timestamp: new Date().toISOString()
  };
}

function generateDemoNurses(): Nurse[] {
  return [
    {
      email: 'anna.mueller@klinik.de',
      name: 'Anna Müller',
      role: 'PFK',
      unit: 'Tour',
      qualifications: ['BLS', 'ACLS', 'Notfall'],
      desired_weekly_hours: 40,
      max_weekly_hours: 45,
      min_rest_hours: 12,
      max_night_shifts_week: 3,
      max_consecutive_days: 6,
      preferred_shift_types: ['Früh', 'Spät'],
      preferred_units: ['Tour'],
      office_from: undefined,
      saturday_off: false,
      only_fd: false,
      max_sd_per_month: undefined,
      cert_BLS_until: '2024-12-31',
      cert_ACLS_until: '2024-12-31',
      active: true,
      timestamp: new Date().toISOString()
    },
    {
      email: 'peter.schmidt@klinik.de',
      name: 'Peter Schmidt',
      role: 'PHK',
      unit: 'Tour',
      qualifications: ['BLS', 'Leitung'],
      desired_weekly_hours: 38,
      max_weekly_hours: 42,
      min_rest_hours: 12,
      max_night_shifts_week: 2,
      max_consecutive_days: 5,
      preferred_shift_types: ['Früh'],
      preferred_units: ['Tour'],
      office_from: undefined,
      saturday_off: true,
      only_fd: false,
      max_sd_per_month: 2,
      cert_BLS_until: '2024-12-31',
      cert_ACLS_until: undefined,
      active: true,
      timestamp: new Date().toISOString()
    },
    {
      email: 'maria.weber@klinik.de',
      name: 'Maria Weber',
      role: 'PDL',
      unit: 'Office',
      qualifications: ['Management', 'BWL'],
      desired_weekly_hours: 40,
      max_weekly_hours: 40,
      min_rest_hours: 12,
      max_night_shifts_week: 0,
      max_consecutive_days: 5,
      preferred_shift_types: ['Früh'],
      preferred_units: ['Office'],
      office_from: '08:00',
      saturday_off: false,
      only_fd: true,
      max_sd_per_month: 0,
      cert_BLS_until: undefined,
      cert_ACLS_until: undefined,
      active: true,
      timestamp: new Date().toISOString()
    },
    {
      email: 'thomas.klein@klinik.de',
      name: 'Thomas Klein',
      role: 'stPDL',
      unit: 'Office',
      qualifications: ['Management', 'BLS'],
      desired_weekly_hours: 38,
      max_weekly_hours: 40,
      min_rest_hours: 12,
      max_night_shifts_week: 0,
      max_consecutive_days: 5,
      preferred_shift_types: ['Früh'],
      preferred_units: ['Office'],
      office_from: '08:00',
      saturday_off: false,
      only_fd: true,
      max_sd_per_month: 0,
      cert_BLS_until: '2024-12-31',
      cert_ACLS_until: undefined,
      active: true,
      timestamp: new Date().toISOString()
    },
    {
      email: 'sabine.hoffmann@klinik.de',
      name: 'Sabine Hoffmann',
      role: 'BrüK',
      unit: 'Office',
      qualifications: ['Büro', 'SAP'],
      desired_weekly_hours: 35,
      max_weekly_hours: 40,
      min_rest_hours: 12,
      max_night_shifts_week: 0,
      max_consecutive_days: 5,
      preferred_shift_types: ['Früh'],
      preferred_units: ['Office'],
      office_from: '08:00',
      saturday_off: false,
      only_fd: true,
      max_sd_per_month: 0,
      cert_BLS_until: undefined,
      cert_ACLS_until: undefined,
      active: true,
      timestamp: new Date().toISOString()
    },
    {
      email: 'klaus.wagner@klinik.de',
      name: 'Klaus Wagner',
      role: 'HW',
      unit: 'Haushalt',
      qualifications: ['Reinigung', 'Wäsche'],
      desired_weekly_hours: 30,
      max_weekly_hours: 35,
      min_rest_hours: 12,
      max_night_shifts_week: 0,
      max_consecutive_days: 5,
      preferred_shift_types: ['Früh'],
      preferred_units: ['Haushalt'],
      office_from: undefined,
      saturday_off: true,
      only_fd: true,
      max_sd_per_month: 0,
      cert_BLS_until: undefined,
      cert_ACLS_until: undefined,
      active: true,
      timestamp: new Date().toISOString()
    },
    {
      email: 'julia.richter@klinik.de',
      name: 'Julia Richter',
      role: 'PFK',
      unit: 'Tour',
      qualifications: ['BLS'],
      desired_weekly_hours: 32,
      max_weekly_hours: 40,
      min_rest_hours: 12,
      max_night_shifts_week: 2,
      max_consecutive_days: 4,
      preferred_shift_types: ['Früh', 'Spät'],
      preferred_units: ['Tour'],
      office_from: undefined,
      saturday_off: true,
      only_fd: false,
      max_sd_per_month: 1,
      cert_BLS_until: '2024-06-30', // Abgelaufen
      cert_ACLS_until: undefined,
      active: true,
      timestamp: new Date().toISOString()
    },
    {
      email: 'michael.bauer@klinik.de',
      name: 'Michael Bauer',
      role: 'PHK',
      unit: 'Tour',
      qualifications: ['BLS', 'ACLS'],
      desired_weekly_hours: 40,
      max_weekly_hours: 45,
      min_rest_hours: 12,
      max_night_shifts_week: 3,
      max_consecutive_days: 6,
      preferred_shift_types: ['Spät', 'Nacht'],
      preferred_units: ['Tour'],
      office_from: undefined,
      saturday_off: false,
      only_fd: false,
      max_sd_per_month: undefined,
      cert_BLS_until: '2024-12-31',
      cert_ACLS_until: '2024-03-31', // Abgelaufen
      active: true,
      timestamp: new Date().toISOString()
    }
  ];
}





