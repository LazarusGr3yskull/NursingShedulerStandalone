import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { ROLES } from '../engine/constants';
export default function NursesPage({ nurses, setNurses }) {
    const [editingNurse, setEditingNurse] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const addNurse = (nurse) => {
        setNurses([...nurses, { ...nurse, timestamp: new Date().toISOString() }]);
        setShowAddForm(false);
    };
    const updateNurse = (updatedNurse) => {
        setNurses(nurses.map(n => n.email === updatedNurse.email ? updatedNurse : n));
        setEditingNurse(null);
    };
    const deleteNurse = (email) => {
        if (confirm('Pflegekraft wirklich löschen?')) {
            setNurses(nurses.filter(n => n.email !== email));
        }
    };
    const toggleActive = (email) => {
        setNurses(nurses.map(n => n.email === email ? { ...n, active: !n.active } : n));
    };
    return (_jsxs("div", { style: { maxWidth: '1200px', margin: '0 auto' }, children: [_jsxs("div", { className: "app-card", style: { marginBottom: '24px' }, children: [_jsxs("div", { style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '24px'
                        }, children: [_jsx("h2", { style: {
                                    margin: 0,
                                    fontSize: 'var(--text-2xl)',
                                    fontWeight: '600',
                                    color: 'var(--fg)'
                                }, children: "\uD83D\uDC65 Pflegekr\u00E4fte verwalten" }), _jsxs("div", { style: { display: 'flex', gap: '12px' }, children: [_jsx("button", { onClick: () => setShowAddForm(true), className: "app-btn app-btn--primary", style: {
                                            fontSize: 'var(--text-sm)',
                                            fontWeight: '500'
                                        }, children: "\u2795 Hinzuf\u00FCgen" }), _jsx("button", { onClick: () => {
                                            // Demo-Daten laden
                                            const demoNurses = generateDemoNurses();
                                            setNurses([...nurses, ...demoNurses]);
                                        }, style: {
                                            background: 'rgba(255,255,255,0.15)',
                                            border: '1px solid rgba(255,255,255,0.3)',
                                            color: '#fff',
                                            padding: '8px 16px',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            fontSize: '14px',
                                            fontWeight: '500'
                                        }, children: "\uD83C\uDFB2 Demo laden" })] })] }), _jsxs("div", { style: {
                            background: 'rgba(255,255,255,0.05)',
                            borderRadius: '12px',
                            overflow: 'hidden',
                            border: '1px solid rgba(255,255,255,0.1)'
                        }, children: [_jsxs("div", { style: {
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(12, 1fr)',
                                    gap: '1px',
                                    background: 'rgba(255,255,255,0.1)',
                                    padding: '12px',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px'
                                }, children: [_jsx("div", { children: "E-Mail" }), _jsx("div", { children: "Name" }), _jsx("div", { children: "Rolle" }), _jsx("div", { children: "Unit" }), _jsx("div", { children: "Skills" }), _jsx("div", { children: "Std/Woche" }), _jsx("div", { children: "Ruhezeit" }), _jsx("div", { children: "Flags" }), _jsx("div", { children: "Zertifikate" }), _jsx("div", { children: "Status" }), _jsx("div", { children: "Erstellt" }), _jsx("div", { children: "Aktionen" })] }), nurses.map((nurse, index) => (_jsxs("div", { style: {
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(12, 1fr)',
                                    gap: '1px',
                                    background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
                                    padding: '12px',
                                    fontSize: '14px',
                                    alignItems: 'center'
                                }, children: [_jsx("div", { style: { fontWeight: '500' }, children: nurse.email }), _jsx("div", { children: nurse.name }), _jsx("div", { style: {
                                            background: 'rgba(255,255,255,0.1)',
                                            padding: '2px 8px',
                                            borderRadius: '12px',
                                            fontSize: '12px',
                                            textAlign: 'center'
                                        }, children: nurse.role }), _jsx("div", { children: nurse.unit }), _jsxs("div", { style: { fontSize: '12px' }, children: [nurse.qualifications.slice(0, 2).join(', '), nurse.qualifications.length > 2 && '...'] }), _jsxs("div", { children: [nurse.desired_weekly_hours || 0, "h / ", nurse.max_weekly_hours || '∞', "h"] }), _jsxs("div", { children: [nurse.min_rest_hours || 12, "h"] }), _jsxs("div", { style: { fontSize: '12px' }, children: [nurse.saturday_off && 'Sa✗ ', nurse.only_fd && 'Nur FD ', nurse.max_sd_per_month && `Max SD:${nurse.max_sd_per_month}`] }), _jsxs("div", { style: { fontSize: '12px' }, children: [nurse.cert_BLS_until && 'BLS ', nurse.cert_ACLS_until && 'ACLS '] }), _jsx("div", { children: _jsx("span", { style: {
                                                background: nurse.active ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                                                color: nurse.active ? '#22c55e' : '#ef4444',
                                                padding: '2px 8px',
                                                borderRadius: '12px',
                                                fontSize: '12px',
                                                fontWeight: '500'
                                            }, children: nurse.active ? 'Aktiv' : 'Inaktiv' }) }), _jsx("div", { style: { fontSize: '12px', opacity: 0.7 }, children: nurse.timestamp ? new Date(nurse.timestamp).toLocaleDateString('de-DE') : '-' }), _jsxs("div", { style: { display: 'flex', gap: '4px' }, children: [_jsx("button", { onClick: () => setEditingNurse(nurse), style: {
                                                    background: 'rgba(59,130,246,0.2)',
                                                    border: '1px solid rgba(59,130,246,0.3)',
                                                    color: '#3b82f6',
                                                    padding: '4px 8px',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                    fontSize: '12px'
                                                }, children: "\u270F\uFE0F" }), _jsx("button", { onClick: () => toggleActive(nurse.email), style: {
                                                    background: nurse.active ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)',
                                                    border: nurse.active ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(34,197,94,0.3)',
                                                    color: nurse.active ? '#ef4444' : '#22c55e',
                                                    padding: '4px 8px',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                    fontSize: '12px'
                                                }, children: nurse.active ? '⏸️' : '▶️' }), _jsx("button", { onClick: () => deleteNurse(nurse.email), style: {
                                                    background: 'rgba(239,68,68,0.2)',
                                                    border: '1px solid rgba(239,68,68,0.3)',
                                                    color: '#ef4444',
                                                    padding: '4px 8px',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                    fontSize: '12px'
                                                }, children: "\uD83D\uDDD1\uFE0F" })] })] }, nurse.email))), nurses.length === 0 && (_jsx("div", { style: {
                                    padding: '48px',
                                    textAlign: 'center',
                                    opacity: 0.6
                                }, children: "Keine Pflegekr\u00E4fte vorhanden. Klicken Sie auf \"Hinzuf\u00FCgen\" oder \"Demo laden\"." }))] })] }), (showAddForm || editingNurse) && (_jsx(NurseForm, { nurse: editingNurse || createEmptyNurse(), onSave: editingNurse ? updateNurse : addNurse, onCancel: () => {
                    setShowAddForm(false);
                    setEditingNurse(null);
                } }))] }));
}
function NurseForm({ nurse, onSave, onCancel }) {
    const [formData, setFormData] = useState(nurse);
    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };
    return (_jsx("div", { style: {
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
        }, children: _jsxs("div", { style: {
                background: 'rgba(255,255,255,0.95)',
                color: '#333',
                borderRadius: '16px',
                padding: '24px',
                maxWidth: '600px',
                width: '90%',
                maxHeight: '80vh',
                overflow: 'auto'
            }, children: [_jsx("h3", { style: { margin: '0 0 24px 0', color: '#333' }, children: nurse.email ? 'Pflegekraft bearbeiten' : 'Neue Pflegekraft' }), _jsxs("form", { onSubmit: handleSubmit, style: { display: 'flex', flexDirection: 'column', gap: '16px' }, children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', marginBottom: '4px', fontWeight: '500' }, children: "E-Mail *" }), _jsx("input", { type: "email", value: formData.email, onChange: (e) => setFormData({ ...formData, email: e.target.value }), required: true, style: {
                                                width: '100%',
                                                padding: '8px 12px',
                                                border: '1px solid #ddd',
                                                borderRadius: '6px',
                                                fontSize: '14px'
                                            } })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', marginBottom: '4px', fontWeight: '500' }, children: "Name *" }), _jsx("input", { type: "text", value: formData.name, onChange: (e) => setFormData({ ...formData, name: e.target.value }), required: true, style: {
                                                width: '100%',
                                                padding: '8px 12px',
                                                border: '1px solid #ddd',
                                                borderRadius: '6px',
                                                fontSize: '14px'
                                            } })] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', marginBottom: '4px', fontWeight: '500' }, children: "Rolle *" }), _jsx("select", { value: formData.role, onChange: (e) => setFormData({ ...formData, role: e.target.value }), required: true, style: {
                                                width: '100%',
                                                padding: '8px 12px',
                                                border: '1px solid #ddd',
                                                borderRadius: '6px',
                                                fontSize: '14px'
                                            }, children: ROLES.map(role => (_jsx("option", { value: role, children: role }, role))) })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', marginBottom: '4px', fontWeight: '500' }, children: "Unit *" }), _jsx("input", { type: "text", value: formData.unit, onChange: (e) => setFormData({ ...formData, unit: e.target.value }), required: true, style: {
                                                width: '100%',
                                                padding: '8px 12px',
                                                border: '1px solid #ddd',
                                                borderRadius: '6px',
                                                fontSize: '14px'
                                            } })] })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', marginBottom: '4px', fontWeight: '500' }, children: "Qualifikationen (kommagetrennt)" }), _jsx("input", { type: "text", value: formData.qualifications.join(', '), onChange: (e) => setFormData({
                                        ...formData,
                                        qualifications: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                                    }), style: {
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid #ddd',
                                        borderRadius: '6px',
                                        fontSize: '14px'
                                    } })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', marginBottom: '4px', fontWeight: '500' }, children: "Gew\u00FCnschte Wochenstunden" }), _jsx("input", { type: "number", value: formData.desired_weekly_hours || '', onChange: (e) => setFormData({
                                                ...formData,
                                                desired_weekly_hours: e.target.value ? Number(e.target.value) : undefined
                                            }), style: {
                                                width: '100%',
                                                padding: '8px 12px',
                                                border: '1px solid #ddd',
                                                borderRadius: '6px',
                                                fontSize: '14px'
                                            } })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', marginBottom: '4px', fontWeight: '500' }, children: "Max. Wochenstunden" }), _jsx("input", { type: "number", value: formData.max_weekly_hours || '', onChange: (e) => setFormData({
                                                ...formData,
                                                max_weekly_hours: e.target.value ? Number(e.target.value) : undefined
                                            }), style: {
                                                width: '100%',
                                                padding: '8px 12px',
                                                border: '1px solid #ddd',
                                                borderRadius: '6px',
                                                fontSize: '14px'
                                            } })] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }, children: [_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '8px' }, children: [_jsx("input", { type: "checkbox", checked: formData.saturday_off, onChange: (e) => setFormData({ ...formData, saturday_off: e.target.checked }) }), "Samstags frei"] }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '8px' }, children: [_jsx("input", { type: "checkbox", checked: formData.only_fd, onChange: (e) => setFormData({ ...formData, only_fd: e.target.checked }) }), "Nur Fr\u00FChdienst"] }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '8px' }, children: [_jsx("input", { type: "checkbox", checked: formData.active, onChange: (e) => setFormData({ ...formData, active: e.target.checked }) }), "Aktiv"] })] }), _jsxs("div", { style: { display: 'flex', gap: '12px', justifyContent: 'flex-end' }, children: [_jsx("button", { type: "button", onClick: onCancel, style: {
                                        background: 'transparent',
                                        border: '1px solid #ddd',
                                        color: '#666',
                                        padding: '8px 16px',
                                        borderRadius: '6px',
                                        cursor: 'pointer',
                                        fontSize: '14px'
                                    }, children: "Abbrechen" }), _jsx("button", { type: "submit", style: {
                                        background: '#6a0dad',
                                        border: 'none',
                                        color: '#fff',
                                        padding: '8px 16px',
                                        borderRadius: '6px',
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        fontWeight: '500'
                                    }, children: "Speichern" })] })] })] }) }));
}
function createEmptyNurse() {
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
function generateDemoNurses() {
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
