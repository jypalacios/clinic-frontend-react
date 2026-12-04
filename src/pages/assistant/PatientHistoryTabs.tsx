import { useState, type KeyboardEvent } from 'react'
import { useResource } from '../../api/hooks'
import { useAuth } from '../../auth/AuthContext'

interface PatientCup {
  id_cup_patient: number
  codigo: string
  nombre: string
  fec_creacion: string | null
}

interface ClinicalRecord {
  id_clinic: number
  id_patients: number
  doctor: { nom_doctors: string; ape_doctors: string }
  fec_creacion: string
  activo: boolean
  total_entradas: number
}

interface Appointment {
  id_appointments: number
  id_patients: number
  fecha_hora: string
  medico: string | null
  nom_estado: string
}

const tabs = [
  { id: 'orders', label: 'Órdenes' },
  { id: 'history', label: 'Historias clínicas' },
  { id: 'appointments', label: 'Historial de citas' },
] as const
type Tab = typeof tabs[number]['id']

function formatDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function PatientHistoryTabs({ patientId }: { patientId: number | null }) {
  const { hasAnyPermission, hasPermission } = useAuth()
  const [activeTab, setActiveTab] = useState<Tab>('orders')
  const canViewClinical = hasAnyPermission(['medical_history.view', 'consultations.view'])
  const canViewAppointments = hasPermission('appointments.view')
  const orders = useResource<PatientCup[]>(
    `/clinical-records/patients/${patientId}/cups`,
    patientId !== null && activeTab === 'orders' && canViewClinical,
  )
  const histories = useResource<ClinicalRecord[]>(
    '/clinical-records/',
    patientId !== null && activeTab === 'history' && canViewClinical,
  )
  const appointments = useResource<Appointment[]>(
    '/appointments/',
    patientId !== null && activeTab === 'appointments' && canViewAppointments,
  )
  const activeResource = activeTab === 'orders' ? orders : activeTab === 'history' ? histories : appointments
  const allowed = activeTab === 'appointments' ? canViewAppointments : canViewClinical
  const patientHistories = (histories.data ?? []).filter((record) => record.id_patients === patientId)
  const patientAppointments = (appointments.data ?? [])
    .filter((appointment) => appointment.id_patients === patientId)
    .sort((a, b) => b.fecha_hora.localeCompare(a.fecha_hora))

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    else return
    event.preventDefault()
    setActiveTab(tabs[next].id)
    document.getElementById(`patient-tab-${tabs[next].id}`)?.focus()
  }

  return (
    <section className="panel patient-history">
      <div className="patient-tabs" role="tablist" aria-label="Información del paciente">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            id={`patient-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="patient-tab-panel"
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(event) => moveTab(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div id="patient-tab-panel" className="patient-tab-content" role="tabpanel" aria-labelledby={`patient-tab-${activeTab}`} tabIndex={0}>
        {patientId === null ? (
          <p className="muted">Seleccione un paciente para consultar su información.</p>
        ) : !allowed ? (
          <p className="notice notice-warning" role="status">No tiene permiso para consultar esta información.</p>
        ) : activeResource.error ? (
          <div className="notice notice-error" role="alert">
            <span>No se pudieron cargar los datos: {activeResource.error}</span>
            <button type="button" className="text-button" onClick={activeResource.reload}>Intentar de nuevo</button>
          </div>
        ) : activeResource.loading || activeResource.data === null ? (
          <p className="muted" role="status">Cargando información…</p>
        ) : activeTab === 'orders' ? (
          orders.data?.length ? (
            <div className="table-scroll"><table>
              <thead><tr><th>Código CUPS</th><th>Procedimiento</th><th>Fecha de asignación</th></tr></thead>
              <tbody>{orders.data.map((order) => (
                <tr key={order.id_cup_patient}><td>{order.codigo}</td><td>{order.nombre}</td><td>{formatDate(order.fec_creacion)}</td></tr>
              ))}</tbody>
            </table></div>
          ) : <p className="muted">No hay procedimientos CUPS asignados a este paciente.</p>
        ) : activeTab === 'history' ? (
          patientHistories.length ? (
            <div className="table-scroll"><table>
              <thead><tr><th>Historia</th><th>Fecha de creación</th><th>Médico</th><th>Entradas</th><th>Estado</th></tr></thead>
              <tbody>{patientHistories.map((record) => (
                <tr key={record.id_clinic}>
                  <td>{record.id_clinic}</td><td>{formatDate(record.fec_creacion)}</td>
                  <td>{record.doctor.nom_doctors} {record.doctor.ape_doctors}</td>
                  <td>{record.total_entradas}</td><td>{record.activo ? 'Activa' : 'Archivada'}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <p className="muted">No hay historias clínicas disponibles para este paciente.</p>
        ) : patientAppointments.length ? (
          <div className="table-scroll"><table>
            <thead><tr><th>Fecha y hora</th><th>Médico</th><th>Estado</th></tr></thead>
            <tbody>{patientAppointments.map((appointment) => (
              <tr key={appointment.id_appointments}>
                <td>{formatDate(appointment.fecha_hora)}</td><td>{appointment.medico || '—'}</td><td>{appointment.nom_estado}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <p className="muted">No hay citas disponibles para este paciente.</p>}
      </div>
    </section>
  )
}
