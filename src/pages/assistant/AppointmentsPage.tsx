import { useEffect, useState, type FormEvent } from 'react'
import { apiRequest } from '../../api/client'
import { useResource } from '../../api/hooks'
import { ResourceTable } from '../../components/ResourceTable'
import { useAuth } from '../../auth/AuthContext'

interface AppointmentRecord {
  id_appointments: number
  id_patients: number
  id_doctors: number
  tipo_appointment: number | null
  fecha_hora: string
  fecha_horaf: string
  nom_estado: string
  first_time: boolean | null
}

interface AppointmentTypeOption {
  id_tipo_appointment: number
  nom_tipo_appointment: string
}

interface PatientOption {
  id_patients: number
  ced_patients: string
  nom_patients: string
  ape_patients: string
  activo: boolean | 0 | 1
  discapacidad?: boolean | null
}

interface DoctorOption {
  id_doctors: number
  nom_doctors: string
  ape_doctors: string
  activo: boolean
}

interface AppointmentForm {
  id_patients: string
  id_doctors: string
  tipo_appointment: string
  fecha_hora: string
  estado: string
  first_time: boolean
}

const emptyForm: AppointmentForm = { id_patients: '', id_doctors: '', tipo_appointment: '', fecha_hora: '', estado: '', first_time: false }

function appointmentFromRow(row: Record<string, unknown>): AppointmentRecord | null {
  const id_appointments = Number(row.id_appointments)
  const id_patients = Number(row.id_patients)
  const id_doctors = Number(row.id_doctors)
  const tipo_appointment = row.tipo_appointment == null ? null : Number(row.tipo_appointment)
  if (
    !Number.isInteger(id_appointments) ||
    !Number.isInteger(id_patients) ||
    !Number.isInteger(id_doctors) ||
    (tipo_appointment !== null && !Number.isInteger(tipo_appointment)) ||
    typeof row.fecha_hora !== 'string' ||
    typeof row.fecha_horaf !== 'string' ||
    typeof row.nom_estado !== 'string'
  ) return null
  return {
    id_appointments,
    id_patients,
    id_doctors,
    tipo_appointment,
    fecha_hora: row.fecha_hora,
    fecha_horaf: row.fecha_horaf,
    nom_estado: row.nom_estado,
    first_time: typeof row.first_time === 'boolean' ? row.first_time : null,
  }
}

function toLocalInputValue(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function toDateInput(offsetDays: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

export function AppointmentsPage() {
  const { hasPermission } = useAuth()
  const canManage = hasPermission('appointments.manage')
  const allAppointments = useResource<AppointmentRecord[]>('/appointments/')
  const patients = useResource<PatientOption[]>('/patients/', canManage)
  const doctors = useResource<DoctorOption[]>('/doctors/', canManage)
  const types = useResource<AppointmentTypeOption[]>('/appointments/types')
  const states = useResource<string[]>('/appointments/estados')
  const [stateFilter, setStateFilter] = useState('')
  const [dateFrom, setDateFrom] = useState(() => toDateInput(-1))
  const [dateTo, setDateTo] = useState(() => toDateInput(2))
  const resource = {
    ...allAppointments,
    data: (allAppointments.data ?? []).filter((appointment) => {
      if (stateFilter && appointment.nom_estado !== stateFilter) return false
      const day = toLocalInputValue(appointment.fecha_hora).slice(0, 10)
      if (!day) return false
      if (dateFrom && day < dateFrom) return false
      if (dateTo && day > dateTo) return false
      return true
    }),
  }
  const [form, setForm] = useState<AppointmentForm>(emptyForm)
  const [patientQuery, setPatientQuery] = useState('')
  const [editing, setEditing] = useState<AppointmentRecord | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [patientHistoryStatus, setPatientHistoryStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [patientHistoryError, setPatientHistoryError] = useState<string | null>(null)
  const [patientHistoryRetry, setPatientHistoryRetry] = useState(0)
  const durationMinutes = form.first_time ? 20 : 10
  const startTime = new Date(form.fecha_hora).getTime()
  const scheduledEnd = Number.isNaN(startTime) ? null : new Date(startTime + durationMinutes * 60_000).toISOString()

  const activePatients = (patients.data ?? []).filter((patient) => patient.activo === 0 || patient.activo === true)
  const patientSearchResults = patientQuery.trim()
    ? activePatients.filter((patient) =>
      `${patient.nom_patients} ${patient.ape_patients} ${patient.ced_patients}`
        .toLocaleLowerCase()
        .includes(patientQuery.trim().toLocaleLowerCase()),
    ).slice(0, 20)
    : []
  const activeDoctors = (doctors.data ?? []).filter((doctor) => doctor.activo)
  const patientNames = new Map(activePatients.map((patient) => [
    patient.id_patients,
    `${patient.nom_patients} ${patient.ape_patients} (${patient.ced_patients})`,
  ]))
  const appointmentTypeNames = new Map((types.data ?? []).map((type) => [
    type.id_tipo_appointment,
    type.nom_tipo_appointment,
  ]))
  const doctorNames = new Map(activeDoctors.map((doctor) => [
    doctor.id_doctors,
    `${doctor.nom_doctors} ${doctor.ape_doctors}`,
  ]))

  function closeForm() {
    setForm(emptyForm)
    setPatientQuery('')
    setEditing(null)
    setFormOpen(false)
    setError(null)
  }

  function startCreate() {
    setForm(emptyForm)
    setPatientQuery('')
    setEditing(null)
    setError(null)
    setFeedback(null)
    setFormOpen(true)
  }

  function startEdit(appointment: AppointmentRecord) {
    setPatientQuery('')
    setForm({
      id_patients: String(appointment.id_patients),
      id_doctors: String(appointment.id_doctors),
      tipo_appointment: appointment.tipo_appointment == null ? '' : String(appointment.tipo_appointment),
      fecha_hora: toLocalInputValue(appointment.fecha_hora),
      estado: appointment.nom_estado,
      first_time: appointment.first_time === true,
    })
    setEditing(appointment)
    setError(null)
    setFeedback(null)
    setFormOpen(true)
  }

  function updateField<K extends keyof AppointmentForm>(field: K, value: AppointmentForm[K]) {
    setForm((current) => ({ ...current, [field]: value }))
    setError(null)
    setFeedback(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing && (!form.id_patients || patientHistoryStatus !== 'ready')) {
      setError(!form.id_patients
        ? 'Seleccione un paciente de los resultados de búsqueda.'
        : 'Espere a que se verifique la historia clínica del paciente.')
      return
    }
    setSubmitting(true)
    setError(null)
    setFeedback(null)
    try {
      const fecha_hora = new Date(form.fecha_hora).toISOString()
      const endpoint = editing ? `/appointments/${editing.id_appointments}` : '/appointments/'
      const payload = editing
        ? {
          id_doctors: Number(form.id_doctors),
          tipo_appointment: Number(form.tipo_appointment),
          fecha_hora,
          estado: form.estado,
        }
        : {
          id_patients: Number(form.id_patients),
          id_doctors: Number(form.id_doctors),
          tipo_appointment: Number(form.tipo_appointment),
          fecha_hora,
          first_time: form.first_time,
        }
      await apiRequest<AppointmentRecord>(endpoint, {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      setFeedback(editing ? 'Cita actualizada correctamente.' : 'Cita creada correctamente.')
      closeForm()
      resource.reload()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible guardar la cita.')
    } finally {
      setSubmitting(false)
    }
  }

  const catalogError = patients.error || doctors.error || types.error
  const catalogLoading = patients.loading || doctors.loading || types.loading

  useEffect(() => {
    if (editing || !form.id_patients) {
      setPatientHistoryStatus('idle')
      setPatientHistoryError(null)
      return
    }

    let cancelled = false
    const patientId = form.id_patients
    setPatientHistoryStatus('loading')
    setPatientHistoryError(null)
    apiRequest<{ has_entries: boolean }>(`/clinical-records/patients/${patientId}/has-entries`)
      .then((history) => {
        if (typeof history?.has_entries !== 'boolean') {
          throw new Error('La respuesta de historia clínica no es válida.')
        }
        if (cancelled) return
        setForm((current) => current.id_patients === patientId
          ? { ...current, first_time: !history.has_entries }
          : current)
        setError(null)
        setPatientHistoryStatus('ready')
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setPatientHistoryStatus('error')
        setPatientHistoryError(reason instanceof Error ? reason.message : 'No se pudo verificar la historia clínica.')
      })
    return () => {
      cancelled = true
    }
  }, [editing, form.id_patients, patientHistoryRetry])

  useEffect(() => {
    if (!formOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) closeForm()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [formOpen, submitting])

  return (
    <section>
      <ResourceTable
        title="Citas"
        description="Agenda citas y reprograma su fecha, hora o médico asignado."
        resource={resource}
        pageSize={10}
        filters={(
          <div className="table-filters">
            <div className="field">
              <label htmlFor="filter-state">Estado</label>
              <select id="filter-state" value={stateFilter} onChange={(event) => setStateFilter(event.target.value)}>
                <option value="">Todos</option>
                {(states.data ?? []).map((state) => <option key={state} value={state}>{state}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filter-from">Fecha inicio</label>
              <input id="filter-from" type="date" value={dateFrom} max={dateTo || undefined} onChange={(event) => setDateFrom(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="filter-to">Fecha fin</label>
              <input id="filter-to" type="date" value={dateTo} min={dateFrom || undefined} onChange={(event) => setDateTo(event.target.value)} />
            </div>
            <button className="button button-secondary" type="button" onClick={() => { setStateFilter(''); setDateFrom(toDateInput(-1)); setDateTo(toDateInput(2)) }}>
              Restablecer
            </button>
          </div>
        )}
        columns={[
          { key: 'id_appointments', label: 'Cita' },
          { key: 'fecha_hora', label: 'Fecha y hora', render: (value) => value ? formatDate(String(value)) : '—' },
          { key: 'fecha_horaf', label: 'Fin programado', render: (value) => value ? formatDate(String(value)) : '—' },
          { key: 'id_patients', label: 'Paciente', render: (value) => patientNames.get(Number(value)) ?? `Paciente #${String(value ?? '')}` },
          { key: 'id_doctors', label: 'Médico', render: (value) => doctorNames.get(Number(value)) ?? `Médico #${String(value ?? '')}` },
          { key: 'tipo_appointment', label: 'Tipo de cita', render: (value) => appointmentTypeNames.get(Number(value)) ?? '—' },
          { key: 'first_time', label: 'Primera vez', render: (value) => value === true ? 'Sí' : value === false ? 'No' : '—' },
          { key: 'nom_estado', label: 'Estado' },
          { key: 'discapacidad', label: 'Discapacidad', render: (value) => value === true ? 'Sí' : 'No' },
        ]}
        actions={canManage ? (row) => {
          const appointment = appointmentFromRow(row)
          if (!appointment) return <span className="muted">Datos incompletos</span>
          return (
            <div className="table-actions">
              <button className="action-button action-button-edit" type="button" onClick={() => startEdit(appointment)}>
                Editar
              </button>
            </div>
          )
        } : undefined}
        emptyMessage="No hay citas registradas."
        headerAction={canManage ? (
          <button className="button button-primary" type="button" onClick={startCreate} aria-expanded={formOpen}>
            + Nueva cita
          </button>
        ) : undefined}
      />

      {feedback && <div className="notice notice-success patient-feedback" role="status">{feedback}</div>}

      {canManage && formOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) closeForm() }}>
        <div className="panel user-form-panel patient-form-panel modal-dialog" id="appointment-form" role="dialog" aria-modal="true" aria-label={editing ? 'Modificar cita' : 'Crear una cita'}>
          <div className="user-form-header">
            <div>
              <span className="eyebrow">{editing ? 'REPROGRAMAR CITA' : 'AGENDA CLÍNICA'}</span>
              <h2>{editing ? `Modificar cita #${editing.id_appointments}` : 'Crear una cita'}</h2>
            </div>
          </div>

          {catalogError && (
            <div className="notice notice-error" role="alert">
              <strong>No se pudieron cargar los catálogos de citas.</strong>
              <span>{catalogError}</span>
              <button className="text-button" type="button" onClick={() => { patients.reload(); doctors.reload(); types.reload() }}>
                Intentar de nuevo
              </button>
            </div>
          )}
          {!catalogLoading && !catalogError && (!activePatients.length || !activeDoctors.length || !types.data?.length) && (
            <div className="notice notice-warning" role="status">
              Verifique que existan tipos de cita, un paciente y un médico activo antes de agendar.
            </div>
          )}
          {error && <div className="notice notice-error" role="alert">{error}</div>}

          <form className="user-form" onSubmit={handleSubmit}>
            <div className="user-form-grid">
              {!editing && (
                <div className="field">
                  <label htmlFor="appointment-patient">Paciente</label>
                  <div className="search-picker">
                  <input
                    id="appointment-patient"
                    type="search"
                    autoComplete="off"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-controls="appointment-patient-results"
                    aria-expanded={!form.id_patients && patientQuery.trim().length > 0}
                    value={patientQuery}
                    placeholder="Buscar por nombre, apellido o documento"
                    onChange={(event) => {
                      setPatientQuery(event.target.value)
                      updateField('id_patients', '')
                    }}
                    required
                    disabled={catalogLoading || Boolean(catalogError) || !activePatients.length}
                  />
                  {!form.id_patients && patientQuery.trim() && (
                    <ul id="appointment-patient-results" className="search-results" role="listbox" aria-label="Resultados de pacientes">
                      {patientSearchResults.length ? patientSearchResults.map((patient) => (
                        <li key={patient.id_patients} role="option" aria-selected={false}>
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => {
                              updateField('id_patients', String(patient.id_patients))
                              updateField('first_time', false)
                              setPatientHistoryStatus('loading')
                              setPatientHistoryError(null)
                              setPatientQuery(`${patient.nom_patients} ${patient.ape_patients} — ${patient.ced_patients}`)
                            }}
                          >
                            <b>{patient.nom_patients} {patient.ape_patients}</b> — {patient.ced_patients}
                          </button>
                        </li>
                      )) : (
                        <li className="cup-selected-empty">No se encontraron pacientes.</li>
                      )}
                    </ul>
                  )}
                  </div>
                  <small>Escriba para buscar y seleccione un paciente de los resultados.</small>
                </div>
              )}
              {editing && (
                <div className="field">
                  <label>Paciente</label>
                  <input value={patientNames.get(editing.id_patients) ?? `Paciente #${editing.id_patients}`} readOnly />
                </div>
              )}
              {(() => {
                const selected = (patients.data ?? []).find((patient) => patient.id_patients === Number(editing ? editing.id_patients : form.id_patients))
                return selected ? (
                  <div className="field">
                    <label>Discapacidad</label>
                    <input value={selected.discapacidad === true ? 'Sí' : 'No'} readOnly />
                  </div>
                ) : null
              })()}
              <div className="field">
                <label htmlFor="appointment-doctor">Médico asignado</label>
                <select
                  id="appointment-doctor"
                  value={form.id_doctors}
                  onChange={(event) => updateField('id_doctors', event.target.value)}
                  required
                  disabled={catalogLoading || Boolean(catalogError) || !activeDoctors.length}
                >
                  <option value="">Seleccione un médico</option>
                  {activeDoctors.map((doctor) => (
                    <option key={doctor.id_doctors} value={doctor.id_doctors}>
                      {doctor.nom_doctors} {doctor.ape_doctors}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="appointment-type">Tipo de cita</label>
                <select
                  id="appointment-type"
                  value={form.tipo_appointment}
                  onChange={(event) => updateField('tipo_appointment', event.target.value)}
                  required
                  disabled={catalogLoading || Boolean(catalogError) || !types.data?.length}
                >
                  <option value="">Seleccione un tipo de cita</option>
                  {(types.data ?? []).map((type) => (
                    <option key={type.id_tipo_appointment} value={type.id_tipo_appointment}>
                      {type.nom_tipo_appointment}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="appointment-date">Fecha y hora</label>
                <input
                  id="appointment-date"
                  type="datetime-local"
                  value={form.fecha_hora}
                  onChange={(event) => updateField('fecha_hora', event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Duración y fin programado</label>
                <p>
                  {!editing && patientHistoryStatus !== 'ready'
                    ? 'Seleccione un paciente para calcular la duración.'
                    : `${durationMinutes} minutos${scheduledEnd ? ` · Fin: ${formatDate(scheduledEnd)}` : ''}`}
                </p>
              </div>
              {!editing && (
                <div className="field">
                  <label htmlFor="appointment-first-time" className="appointment-checkbox">
                    <input
                      id="appointment-first-time"
                      type="checkbox"
                      checked={form.first_time}
                      onChange={(event) => updateField('first_time', event.target.checked)}
                      disabled={patientHistoryStatus !== 'ready'}
                    />
                    Primera vez
                  </label>
                  {form.id_patients && patientHistoryStatus === 'loading' && (
                    <small>Verificando si tiene entradas en su historia clínica…</small>
                  )}
                  {patientHistoryError && (
                    <div className="notice notice-error" role="alert">
                      <span>No se pudo verificar la historia clínica: {patientHistoryError}</span>
                      <button className="text-button" type="button" onClick={() => setPatientHistoryRetry((value) => value + 1)}>
                        Reintentar
                      </button>
                    </div>
                  )}
                </div>
              )}
              {editing && (
                <div className="field">
                  <label htmlFor="appointment-state">Estado</label>
                  <select
                    id="appointment-state"
                    value={form.estado}
                    onChange={(event) => updateField('estado', event.target.value)}
                    required
                    disabled={states.loading || Boolean(states.error)}
                  >
                    {(states.data ?? [editing.nom_estado]).map((state) => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="user-form-actions">
              <button className="button button-secondary" type="button" onClick={closeForm} disabled={submitting}>
                Cancelar
              </button>
              <button
                className="button button-primary"
                type="submit"
                disabled={submitting || catalogLoading || Boolean(catalogError) || !types.data?.length || !activeDoctors.length || (!editing && (!activePatients.length || !form.id_patients || patientHistoryStatus !== 'ready'))}
              >
                {submitting ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear cita'}
              </button>
            </div>
          </form>
        </div>
        </div>
      )}
    </section>
  )
}
