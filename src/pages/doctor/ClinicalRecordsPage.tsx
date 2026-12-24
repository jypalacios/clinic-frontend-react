import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { apiRequest } from '../../api/client'
import { useResource } from '../../api/hooks'
import { ResourceTable } from '../../components/ResourceTable'
import { SearchMultiSelect } from '../../components/SearchMultiSelect'
import { useAuth } from '../../auth/AuthContext'
import { useNavigate, useSearchParams } from 'react-router-dom'

interface PatientOption {
  id_patients: number
  ced_patients: string
  nom_patients: string
  ape_patients: string
  edad: number
  nom_sexo: string
}

const DILATION_ALERT_MS = 20 * 60_000

interface AllergyInfo {
  id_alergia: number
  id_tipo_alergia: number | null
  nom_tipo_alergia?: string | null
  activo: boolean | null
}

interface AllergyTypeOption {
  id_tipo_alergia: number
  nom_tipo_alergia: string
  activo: boolean
}
const WAITING_ROOM_STATE = 'EN SALA DE ESPERA'
const ATTENDED_STATE = 'ATENDIDA'
const SCHEDULED_STATES = ['PROGRAMADA', WAITING_ROOM_STATE, 'CONFIRMADA']

interface DoctorAppointment {
  id_appointments: number
  id_patients: number
  tipo_appointment: number | null
  paciente: string | null
  fecha_hora: string
  nom_estado: string
  fec_ingreso: string | null
  fec_dilatacion: string | null
  prioridad: boolean | null
  first_time: boolean | null
}

interface AppointmentType {
  id_tipo_appointment: number
  nom_tipo_appointment: string
  logo?: string | null
  path?: string | null
}

interface ClinicalEntry {
  id_entries: number
  id_clinics: number
  id_doctors: number
  id_appointment: number | null
  id_tipo_appointment: number | null
  id_entries_rectifica: number | null
  fec_entrada: string
  motivo_consulta: string
  enfermedad_actual: string | null
  recomendaciones: string | null
  plan: string | null
  formulacion: string | null
  notas: string | null
  peso: number | null
  talle: number | null
  pio_od: number | null
  pio_oi: number | null
  medidas?: { id_hc_medida: number; id_hc_detalle: number; detalle_medida: string | null; general: string | null; derecho: string | null; izquierdo: string | null; det_derecho: string | null; det_izquierdo: string | null; detalle: string | null }[]
  medico: string
  nom_espect: string
  measure_mode: 'detalle' | 'ojos'
  diagnosticos?: { id_diag: number; codigo: string; diagnostico: string }[]
  antecedentes?: ClinicalAntecedent[]
  revision_sistemas?: ClinicalRevisionSystem[]
}

interface AntecedentType {
  id_sub_antecedente: number
  id_cli_antecedente: number
  det_cli_antecedente: string
  det_sub_antecedente: string
}

interface ClinicalAntecedent extends AntecedentType {
  id_cli_entries_antecedente: number
  medida_cli_antecedente: string
  checked: boolean
}

interface RevisionSystemType {
  id_revision_sistema: number
  det_revision_sistemas: string
}

interface ClinicalRevisionSystem extends RevisionSystemType {
  checked: boolean
  medida_revision: string
}

interface DiagnosisOption {
  id_diag: number
  codigo: string
  titulo: string
}

interface ClinicalRecord {
  id_clinic: number
  id_patients: number
  patient: PatientOption
  id_doctors: number
  doctor: { id_doctors: number; nom_doctors: string; ape_doctors: string }
  fec_creacion: string
  activo: boolean
  entries: ClinicalEntry[]
}

interface CupOption {
  id_cup: number
  codigo: string
  nombre: string
}

interface EntryForm {
  motivo_consulta: string
  enfermedad_actual: string
  recomendaciones: string
  plan: string
  formulacion: string
  notas: string
  peso: string
  talle: string
  pio_od: string
  pio_oi: string
  medidas: Record<number, { derecho: string; izquierdo: string; detalle: string }>
  antecedentes: Record<number, { checked: boolean; value: string }>
  revision_sistemas: Record<number, { checked: boolean; value: string }>
}

interface MeasureType {
  id_hc_detalle: number
  general: string
  detalle: string
}

interface MeasureConfig {
  mode: 'detalle' | 'ojos'
  types: MeasureType[]
}

const VISUAL_ACUITY_OPTIONS = [
  '20/20', '20/25', '20/30', '20/40', '20/50', '20/60', '20/80',
  '20/100', '20/200', '20/400', 'CD', 'MM', 'PL', 'NPL', 'PH',
]

function isDistanceVisualAcuity(item: MeasureType): boolean {
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()
  return normalize(item.general) === 'agudeza visual'
    && ['lejana con correccion', 'lejana sin correccion'].includes(normalize(item.detalle))
}

function formatDistanceVisualAcuityLabel(value: string): string {
  const normalized = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()
  if (!['lejana con correccion', 'lejana sin correccion'].includes(normalized)) {
    return value
  }
  return /\bph$/i.test(value.trim()) ? value : `${value} ph`
}

const emptyEntry: EntryForm = {
  motivo_consulta: '',
  enfermedad_actual: '',
  recomendaciones: '',
  plan: '',
  formulacion: '',
  notas: '',
  peso: '',
  talle: '',
  pio_od: '',
  pio_oi: '',
  medidas: {},
  antecedentes: {},
  revision_sistemas: {},
}

function entryToForm(entry: ClinicalEntry): EntryForm {
  return {
    motivo_consulta: entry.motivo_consulta,
    enfermedad_actual: entry.enfermedad_actual ?? '',
    recomendaciones: entry.recomendaciones ?? '',
    plan: entry.plan ?? '',
    formulacion: entry.formulacion ?? '',
    notas: entry.notas ?? '',
    peso: entry.peso != null ? String(entry.peso) : '',
    talle: entry.talle != null ? String(entry.talle) : '',
    pio_od: entry.pio_od != null ? String(entry.pio_od) : '',
    pio_oi: entry.pio_oi != null ? String(entry.pio_oi) : '',
    medidas: Object.fromEntries(
      (entry.medidas ?? []).map((m) => [m.id_hc_detalle, { derecho: m.derecho ?? '', izquierdo: m.izquierdo ?? '', detalle: m.detalle ?? '' }]),
    ),
    antecedentes: Object.fromEntries(
      (entry.antecedentes ?? []).map((item) => [item.id_sub_antecedente, { checked: item.checked, value: item.medida_cli_antecedente }]),
    ),
    revision_sistemas: Object.fromEntries(
      (entry.revision_sistemas ?? []).map((item) => [item.id_revision_sistema, { checked: item.checked, value: item.medida_revision }]),
    ),
  }
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export interface ClinicalRecordsAccess {
  createPermission: string
  editPermission: string
  archivePermission?: string
  title: string
  entityName: string
  pluralEntityName: string
  readOnlyDescription: string
  createDescription: string
  filterToScheduledPatients?: boolean
  appointmentPatientAction?: boolean
  createInModal?: boolean
  // Ruta de la página que reemplaza los popups; recibe el id del paciente.
  statePath?: string
}

export function ClinicalRecordsPage({
  access,
  focusPatientId,
}: {
  access: ClinicalRecordsAccess
  focusPatientId?: number
}) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const appointmentParam = searchParams.get('appointment')
  const pageMode = focusPatientId !== undefined
  const asModal = Boolean(access.createInModal) && !pageMode
  const { user, role, hasPermission } = useAuth()
  const canCreate = role === 'doctor' && hasPermission(access.createPermission)
  const canEdit = role === 'doctor' && hasPermission(access.editPermission)
  const canWrite = canCreate || canEdit
  const canArchive = access.archivePermission !== undefined
    && role === 'admin'
    && hasPermission(access.archivePermission)
  const resource = useResource<ClinicalRecord[]>('/clinical-records/')
  const revisionSystemTypes = useResource<RevisionSystemType[]>('/clinical-records/revision-sistemas', pageMode && canWrite)
  const patients = useResource<PatientOption[]>('/patients/', canCreate)
  const appointments = useResource<DoctorAppointment[]>(
    '/appointments/',
    hasPermission('appointments.view')
      && (role === 'doctor' || access.filterToScheduledPatients === true),
  )
  const appointmentTypes = useResource<AppointmentType[]>(
    '/appointments/types',
    pageMode && hasPermission('appointments.view'),
  )
  const scheduledAppointments = {
    ...appointments,
    data: (appointments.data ?? []).filter((appointment) => SCHEDULED_STATES.includes(appointment.nom_estado)),
  }
  const scheduledPatientIds = new Set(
    scheduledAppointments.data.map((appointment) => appointment.id_patients),
  )
  const visibleResource = access.filterToScheduledPatients
    ? {
        ...resource,
        data: appointments.loading || appointments.error
          ? []
          : (resource.data ?? []).filter((record) => scheduledPatientIds.has(record.id_patients)),
        error: resource.error ?? appointments.error,
        loading: resource.loading || appointments.loading,
        reload: () => {
          resource.reload()
          appointments.reload()
        },
      }
    : resource
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const assignedPatientIds = new Set(
    (appointments.data ?? [])
      .filter((appointment) => !['CANCELADA', 'NO_ASISTIO'].includes(appointment.nom_estado))
      .map((appointment) => appointment.id_patients),
  )
  const assignedPatients = (patients.data ?? []).filter((patient) => assignedPatientIds.has(patient.id_patients))
  const patientOptionsLoading = patients.loading || appointments.loading
  const [selectedRecord, setSelectedRecord] = useState<ClinicalRecord | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [entryRecordId, setEntryRecordId] = useState<number | null>(null)
  const [correctionEntry, setCorrectionEntry] = useState<ClinicalEntry | null>(null)
  const [patientId, setPatientId] = useState('')
  const selectedPatient = assignedPatients.find((patient) => patient.id_patients === Number(patientId))
  const [entryForm, setEntryFormState] = useState<EntryForm>(emptyEntry)
  const [selectedCups, setSelectedCups] = useState<CupOption[]>([])
  const [selectedDiags, setSelectedDiags] = useState<DiagnosisOption[]>([])
  const cupIds = selectedCups.map((cup) => cup.id_cup)
  const diagIds = selectedDiags.map((diag) => diag.id_diag)

  const headerPatient = selectedRecord?.patient ?? selectedPatient
  const headerDoctor = selectedRecord
    ? `${selectedRecord.doctor.nom_doctors} ${selectedRecord.doctor.ape_doctors}`
    : [user?.nombre, user?.apellido].filter(Boolean).join(' ') || '—'
  const patientHeaderCard = pageMode ? (
    <div className="panel consult-patient-card">
      {headerPatient ? (
        <>
          <span className="eyebrow">PACIENTE</span>
          <h1>{headerPatient.nom_patients} {headerPatient.ape_patients}</h1>
          <dl className="consult-patient-facts">
            <div><dt>Identificación</dt><dd>{headerPatient.ced_patients}</dd></div>
            <div><dt>Edad</dt><dd>{headerPatient.edad} {headerPatient.edad === 1 ? 'año' : 'años'}</dd></div>
            <div><dt>Género</dt><dd>{headerPatient.nom_sexo}</dd></div>
            <div><dt>Médico tratante</dt><dd>{headerDoctor}</dd></div>
          </dl>
        </>
      ) : (
        <div className="notice" role="status">Cargando información del paciente…</div>
      )}
    </div>
  ) : null
  // Cualquier reemplazo completo del formulario también reinicia los CUPS elegidos.
  function setEntryForm(value: EntryForm) {
    setEntryFormState(value)
    setSelectedCups([])
    setSelectedDiags([])
  }
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [statusAppointment, setStatusAppointment] = useState<DoctorAppointment | null>(null)
  const [newStatus, setNewStatus] = useState(WAITING_ROOM_STATE)
  const [statusSubmitting, setStatusSubmitting] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)
  const createPanelRef = useRef<HTMLDivElement>(null)
  const detailPanelRef = useRef<HTMLDivElement>(null)

  const modalOpen = asModal && createOpen && canCreate
  const allergyPatientId = pageMode
    ? focusPatientId ?? 0
    : access.createInModal
      ? (modalOpen ? Number(patientId) : selectedRecord?.id_patients ?? 0)
      : 0
  const allergies = useResource<AllergyInfo[]>(
    `/allergies/?patient_id=${allergyPatientId}`,
    allergyPatientId > 0,
  )
  const allergyTypes = useResource<AllergyTypeOption[]>('/allergy-types/', pageMode && canCreate)
  const [allergyModalOpen, setAllergyModalOpen] = useState(false)
  const [allergySubmitting, setAllergySubmitting] = useState(false)
  const [allergyError, setAllergyError] = useState<string | null>(null)
  const [selectedAllergyTypeId, setSelectedAllergyTypeId] = useState('')
  const activePatientAllergies = (allergies.data ?? []).filter((item) => item.activo === true)
  const assignedAllergyTypeIds = new Set(activePatientAllergies.map((item) => item.id_tipo_alergia))
  const availableAllergyTypes = (allergyTypes.data ?? []).filter(
    (type) => type.activo && !assignedAllergyTypeIds.has(type.id_tipo_alergia),
  )
  const allergyBanner = (access.createInModal || pageMode) && allergyPatientId > 0 ? (
    allergies.loading ? (
      <div className="notice allergy-banner" role="status">Consultando alergias…</div>
    ) : allergies.error ? (
      <div className="notice notice-warning allergy-banner" role="alert">No se pudieron consultar las alergias del paciente.</div>
    ) : (() => {
      const active = (allergies.data ?? []).filter((item) => item.activo)
      return active.length ? (
        <div className="notice notice-error allergy-banner" role="alert">
          <strong>⚠ Paciente con alergias:</strong>
          <span>{[...new Set(active.map((item) => item.nom_tipo_alergia ?? 'Sin tipo'))].join(', ')}</span>
        </div>
      ) : (
        <div className="notice notice-success allergy-banner" role="status">Sin alergias registradas.</div>
      )
    })()
  ) : null

  const entryModalOpen = asModal && Boolean(selectedRecord)
  const statusModalOpen = statusAppointment !== null
  const anyModalOpen = modalOpen || entryModalOpen || statusModalOpen || allergyModalOpen

  function closeAllergyModal() {
    if (allergySubmitting) return
    setAllergyModalOpen(false)
    setSelectedAllergyTypeId('')
    setAllergyError(null)
  }

  async function associateAllergy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAllergySubmitting(true)
    setAllergyError(null)
    try {
      await apiRequest('/allergies/', {
        method: 'POST',
        body: JSON.stringify({
          id_patients: allergyPatientId,
          id_tipo_alergia: Number(selectedAllergyTypeId),
        }),
      })
      setAllergyModalOpen(false)
      setSelectedAllergyTypeId('')
      allergies.reload()
    } catch (reason) {
      setAllergyError(getErrorMessage(reason, 'No fue posible asociar la alergia al paciente.'))
    } finally {
      setAllergySubmitting(false)
    }
  }

  function openStatusModal(appointment: DoctorAppointment) {
    setStatusAppointment(appointment)
    setNewStatus(appointment.nom_estado)
    setStatusError(null)
    setNotice(null)
  }

  function closeStatusModal() {
    setStatusAppointment(null)
    setStatusError(null)
  }

  async function changeAppointmentStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!statusAppointment || statusAppointment.nom_estado !== WAITING_ROOM_STATE || newStatus !== ATTENDED_STATE) return
    setStatusSubmitting(true)
    setStatusError(null)
    try {
      await apiRequest(`/appointments/${statusAppointment.id_appointments}/finaliza`, { method: 'PUT' })
      setNotice(`La cita #${statusAppointment.id_appointments} quedó como ${ATTENDED_STATE}.`)
      closeStatusModal()
      appointments.reload()
    } catch (reason) {
      setStatusError(getErrorMessage(reason, 'No fue posible cambiar el estado de la cita.'))
    } finally {
      setStatusSubmitting(false)
    }
  }

  function closeDetail() {
    setSelectedRecord(null)
    resetEntryForm()
  }

  function closeCreate() {
    setCreateOpen(false)
    setPatientId('')
    setEntryForm(emptyEntry)
    setError(null)
  }

  const pageInitialized = useRef(false)
  const entryAutoOpened = useRef(false)
  // Abre el formulario de evolución una sola vez cuando la historia activa está lista y hay permiso.
  useEffect(() => {
    if (!pageMode || entryAutoOpened.current || !selectedRecord) return
    if (canCreate && selectedRecord.activo) {
      entryAutoOpened.current = true
      if (entryRecordId === null) startNewEntry(selectedRecord)
    }
  })
  useEffect(() => {
    if (!pageMode || !access.statePath) return
    if (!pageInitialized.current) {
      if (resource.loading || appointments.loading) return
      const existing = resource.data?.find((record) => record.id_patients === focusPatientId)
      const hasAppointment = assignedPatientIds.has(focusPatientId)
      if (existing) setSelectedRecord(existing)
      else if (canCreate && hasAppointment) {
        setPatientId(String(focusPatientId))
        setCreateOpen(true)
      } else {
        navigate('/doctor/consult', { replace: true })
        return
      }
      pageInitialized.current = true
      return
    }
    if (!createOpen && !selectedRecord) navigate('/doctor/consult', { replace: true })
  })

  useEffect(() => {
    if (!access.appointmentPatientAction || anyModalOpen) return
    const target = createOpen ? createPanelRef.current : selectedRecord ? detailPanelRef.current : null
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [access.appointmentPatientAction, createOpen, anyModalOpen, selectedRecord])

  useEffect(() => {
    if (!entryModalOpen || entryRecordId === null) return
    detailPanelRef.current?.parentElement?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [entryModalOpen, entryRecordId, correctionEntry])

  useEffect(() => {
    if (!anyModalOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || submitting || statusSubmitting || allergySubmitting) return
      if (statusModalOpen) closeStatusModal()
      else if (allergyModalOpen) closeAllergyModal()
      else if (modalOpen) closeCreate()
      else if (entryRecordId !== null) resetEntryForm()
      else closeDetail()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [anyModalOpen, modalOpen, statusModalOpen, allergyModalOpen, submitting, statusSubmitting, allergySubmitting, entryRecordId])

  function resetEntryForm() {
    setEntryRecordId(null)
    setCorrectionEntry(null)
    setEntryForm(emptyEntry)
    setError(null)
  }

  function updateEntry(field: keyof EntryForm, value: string) {
    setEntryFormState((current) => ({ ...current, [field]: value }))
    setError(null)
    setNotice(null)
  }

  function updateMeasure(id: number, field: 'derecho' | 'izquierdo' | 'detalle', value: string) {
    setEntryFormState((current) => ({
      ...current,
      medidas: {
        ...current.medidas,
        [id]: { ...(current.medidas[id] ?? { derecho: '', izquierdo: '', detalle: '' }), [field]: value },
      },
    }))
    setError(null)
    setNotice(null)
  }

  function updateRevisionSystem(id: number, changes: Partial<{ checked: boolean; value: string }>) {
    setEntryFormState((current) => {
      const previous = current.revision_sistemas[id] ?? { checked: false, value: '' }
      const updated = { ...previous, ...changes }
      if (changes.checked === false) updated.value = ''
      return {
        ...current,
        revision_sistemas: { ...current.revision_sistemas, [id]: updated },
      }
    })
    setError(null)
    setNotice(null)
  }

  function payloadFromEntry() {
    const { peso, talle, pio_od, pio_oi, medidas, antecedentes, revision_sistemas, ...text } = entryForm
    const toNumber = (value: string) => {
      const parsed = Number(value.trim().replace(',', '.'))
      return value.trim() && Number.isFinite(parsed) ? parsed : null
    }
    return {
      ...Object.fromEntries(
        Object.entries(text).map(([key, value]) => [key, (value as string).trim() || null]),
      ),
      medidas: Object.entries(medidas)
        .map(([id, m]) => measureTypes.data?.mode === 'detalle'
          ? { id_hc_detalle: Number(id), detalle: m.detalle.trim() || null }
          : { id_hc_detalle: Number(id), derecho: m.derecho.trim() || null, izquierdo: m.izquierdo.trim() || null })
        .filter((m) => 'detalle' in m ? m.detalle : m.derecho || m.izquierdo),
      peso: toNumber(peso),
      talle: toNumber(talle),
      pio_od: toNumber(pio_od),
      pio_oi: toNumber(pio_oi),
      id_cups: cupIds,
      id_diags: diagIds,
      ...(pageMode ? {
        revision_sistemas: (revisionSystemTypes.data ?? []).map((item) => {
          const value = revision_sistemas[item.id_revision_sistema] ?? { checked: false, value: '' }
          return {
            id_revision_sistema: item.id_revision_sistema,
            checked: value.checked,
            medida_revision: value.checked ? value.value.trim() : '',
          }
        }),
      } : {}),
      ...(measureAppointmentId ? {
        id_appointment: measureAppointmentId,
      } : {}),
      ...(pageMode && focusedAppointment ? {
        antecedentes: (antecedentTypes.data ?? [])
          .filter((item) => antecedentes[item.id_sub_antecedente]?.checked)
          .map((item) => ({
            id_sub_antecedente: item.id_sub_antecedente,
            medida_cli_antecedente: antecedentes[item.id_sub_antecedente].value.trim(),
          })),
      } : {}),
    }
  }

  function appointmentToFinalize(patientIdValue: number = Number(patientId)): DoctorAppointment | undefined {
    const id = patientIdValue
    if (pageMode && appointmentParam !== null) {
      return scheduledAppointments.data.find((item) =>
        item.id_patients === id && String(item.id_appointments) === appointmentParam)
    }
    const today = new Date().toDateString()
    return scheduledAppointments.data
      .filter((item) => item.id_patients === id)
      .sort((a, b) => {
        const aToday = new Date(a.fecha_hora).toDateString() === today ? 0 : 1
        const bToday = new Date(b.fecha_hora).toDateString() === today ? 0 : 1
        return aToday - bToday || new Date(a.fecha_hora).getTime() - new Date(b.fecha_hora).getTime()
      })[0]
  }

  const focusedAppointment = pageMode && focusPatientId ? appointmentToFinalize(focusPatientId) : undefined
  const routeAppointment = pageMode && focusPatientId && appointmentParam !== null
    ? appointments.data?.find((item) =>
      item.id_patients === focusPatientId && String(item.id_appointments) === appointmentParam)
    : undefined
  const entryPatientId = pageMode
    ? focusPatientId
    : modalOpen
      ? Number(patientId)
      : selectedRecord?.id_patients
  const activeAppointment = entryPatientId ? appointmentToFinalize(entryPatientId) : undefined
  const measureAppointmentId = correctionEntry?.id_appointment
    ?? routeAppointment?.id_appointments
    ?? activeAppointment?.id_appointments
  const measureConfigPath = `/clinical-records/measure-config${measureAppointmentId
    ? `?appointment_id=${encodeURIComponent(measureAppointmentId)}`
    : ''}`
  const measureTypes = useResource<MeasureConfig>(measureConfigPath, canWrite)
  const antecedentTypes = useResource<AntecedentType[]>(
    `/clinical-records/appointments/${focusedAppointment?.id_appointments ?? 0}/antecedents`,
    pageMode && Boolean(focusedAppointment),
  )
  const hasSelectedAntecedents = Object.values(entryForm.antecedentes).some((item) => item.checked)
  const antecedentSaveBlocked = pageMode && (
    appointments.loading || Boolean(appointments.error)
    || (focusedAppointment ? antecedentTypes.loading || Boolean(antecedentTypes.error) : hasSelectedAntecedents)
  )
  const revisionSystemsSaveBlocked = pageMode && canWrite
    && (revisionSystemTypes.loading || Boolean(revisionSystemTypes.error))
  const appointmentLogoType = focusedAppointment?.tipo_appointment == null
    ? undefined
    : appointmentTypes.data?.find((item) => item.id_tipo_appointment === focusedAppointment.tipo_appointment)

  async function createHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!(Number(patientId) > 0)) {
      setError('Seleccione un paciente desde sus citas programadas.')
      return
    }
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const finalize = submitter?.getAttribute('data-finalize') === 'true'
    const appointment = finalize ? appointmentToFinalize() : undefined
    if (finalize && !appointment) {
      setError('El paciente no tiene una cita programada para finalizar.')
      return
    }
    setSubmitting(true)
    setError(null)
    setNotice(null)
    let created: ClinicalRecord
    try {
      created = await apiRequest<ClinicalRecord>('/clinical-records/', {
        method: 'POST',
        body: JSON.stringify({ id_patients: Number(patientId), ...payloadFromEntry() }),
      })
    } catch (reason) {
      setError(getErrorMessage(reason, `No fue posible crear ${access.entityName}.`))
      setSubmitting(false)
      return
    }
    try {
      if (appointment) {
        await apiRequest(`/appointments/${appointment.id_appointments}/finaliza`, { method: 'PUT' })
        setNotice(`${access.entityName} guardada y consulta finalizada; la cita quedó como ATENDIDA.`)
        setSelectedRecord(null)
        appointments.reload()
      } else {
        setNotice(`${access.entityName} y primera nota registradas correctamente.`)
        setSelectedRecord(created)
      }
      setPatientId('')
      setEntryForm(emptyEntry)
      setCreateOpen(false)
      resource.reload()
    } catch (reason) {
      setPatientId('')
      setEntryForm(emptyEntry)
      setCreateOpen(false)
      setSelectedRecord(created)
      resource.reload()
      setError(getErrorMessage(reason, 'La historia se guardó, pero no fue posible finalizar la consulta.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function saveEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (entryRecordId === null) return
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const finalize = submitter?.getAttribute('data-finalize') === 'true'
    const appointment = finalize && selectedRecord ? appointmentToFinalize(selectedRecord.id_patients) : undefined
    if (finalize && !appointment) {
      setError('El paciente no tiene una cita programada para finalizar.')
      return
    }
    setSubmitting(true)
    setError(null)
    setNotice(null)
    const endpoint = correctionEntry
      ? `/clinical-records/${entryRecordId}/entries/${correctionEntry.id_entries}`
      : `/clinical-records/${entryRecordId}/entries`
    try {
      const updated = await apiRequest<ClinicalRecord>(endpoint, {
        method: correctionEntry ? 'PUT' : 'POST',
        body: JSON.stringify(payloadFromEntry()),
      })
      setSelectedRecord(updated)
      setNotice(correctionEntry
        ? 'Rectificación guardada como una nueva nota; el registro original se conserva.'
        : 'Evolución agregada correctamente.')
      resetEntryForm()
      resource.reload()
    } catch (reason) {
      setError(getErrorMessage(reason, 'No fue posible guardar la nota clínica.'))
      setSubmitting(false)
      return
    }
    try {
      if (appointment) {
        await apiRequest(`/appointments/${appointment.id_appointments}/finaliza`, { method: 'PUT' })
        setNotice(`${access.entityName} guardada y consulta finalizada; la cita quedó como ATENDIDA.`)
        setSelectedRecord(null)
        appointments.reload()
      }
    } catch (reason) {
      setError(getErrorMessage(reason, 'La nota se guardó, pero no fue posible finalizar la consulta.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function archiveRecord(record: ClinicalRecord) {
    const confirmed = window.confirm(
      `¿Archivar la historia clínica de ${record.patient.nom_patients} ${record.patient.ape_patients}? Las notas se conservarán.`,
    )
    if (!confirmed) return
    setError(null)
    setNotice(null)
    try {
      await apiRequest(`/clinical-records/${record.id_clinic}`, { method: 'DELETE' })
      if (selectedRecord?.id_clinic === record.id_clinic) setSelectedRecord(null)
      setNotice('Historia archivada. Su contenido clínico se conserva íntegro.')
      resource.reload()
    } catch (reason) {
      setError(getErrorMessage(reason, 'No fue posible archivar la historia clínica.'))
    }
  }

  async function restoreRecord(record: ClinicalRecord) {
    setError(null)
    setNotice(null)
    try {
      await apiRequest(`/clinical-records/${record.id_clinic}/restore`, { method: 'PUT' })
      setNotice('Historia restaurada. Se conservan todas sus notas clínicas.')
      resource.reload()
    } catch (reason) {
      setError(getErrorMessage(reason, 'No fue posible restaurar la historia clínica.'))
    }
  }

  function startCorrection(record: ClinicalRecord, entry: ClinicalEntry) {
    setSelectedRecord(record)
    setEntryRecordId(record.id_clinic)
    setCorrectionEntry(entry)
    setEntryForm(entryToForm(entry))
    setError(null)
    setNotice(null)
  }

  function startNewEntry(record: ClinicalRecord) {
    setSelectedRecord(record)
    setEntryRecordId(record.id_clinic)
    setCorrectionEntry(null)
    setEntryForm(record.entries[0] ? entryToForm(record.entries[0]) : emptyEntry)
    setError(null)
    setNotice(null)
  }

  function openAppointmentPatient(patientId: number, appointmentId?: number) {
    if (!Number.isInteger(patientId) || patientId <= 0) return
    if (access.statePath) {
      navigate(`${access.statePath}/${patientId}${appointmentId ? `?appointment=${appointmentId}` : ''}`)
      return
    }
    const existingRecord = resource.data?.find((record) => record.id_patients === patientId)
    setError(null)
    setNotice(null)
    if (existingRecord) {
      setSelectedRecord(existingRecord)
      setCreateOpen(false)
      resetEntryForm()
      return
    }
    setSelectedRecord(null)
    setEntryRecordId(null)
    setCorrectionEntry(null)
    setPatientId(String(patientId))
    setEntryForm(emptyEntry)
    setCreateOpen(true)
  }

  function antecedentCard(prefix: string): ReactNode {
    if (!pageMode) return null
    const groups = new Map<string, AntecedentType[]>()
    for (const item of antecedentTypes.data ?? []) {
      groups.set(item.det_cli_antecedente, [...(groups.get(item.det_cli_antecedente) ?? []), item])
    }
    return (
      <section className="panel clinical-antecedents-card clinical-field-wide" aria-label="Antecedentes">
        <div className="user-form-header"><h2>Antecedentes</h2></div>
        {appointments.loading ? <p role="status">Consultando la cita…</p>
          : appointments.error ? <p role="alert">No se pudo consultar la cita: {appointments.error}</p>
          : !focusedAppointment ? <p>No hay una cita programada disponible para cargar antecedentes.{hasSelectedAntecedents && ' Se requiere una cita para guardar los antecedentes seleccionados.'}</p>
          : antecedentTypes.loading ? <p role="status">Consultando antecedentes…</p>
          : antecedentTypes.error ? (
            <div className="notice notice-error" role="alert">
              <span>No se pudieron consultar los antecedentes: {antecedentTypes.error}</span>
              <button type="button" className="text-button" onClick={antecedentTypes.reload}>Reintentar</button>
            </div>
          ) : !groups.size ? <p>No hay antecedentes configurados para la especialidad de esta cita.{hasSelectedAntecedents && ' Los antecedentes anteriores no se copiarán a la nueva nota.'}</p>
          : <>
            {Object.entries(entryForm.antecedentes).some(([id, value]) => value.checked && !antecedentTypes.data?.some((item) => item.id_sub_antecedente === Number(id))) && (
              <p className="notice notice-warning">Los antecedentes anteriores que no pertenezcan a esta especialidad no se copiarán a la nueva nota.</p>
            )}
            {[...groups.entries()].map(([group, items]) => (
            <fieldset key={group} className="clinical-antecedents-group">
              <legend>{group}</legend>
              <div className="clinical-antecedents-grid">
              {items.map((item) => {
                const value = entryForm.antecedentes[item.id_sub_antecedente] ?? { checked: false, value: '' }
                const id = `${prefix}-antecedent-${item.id_sub_antecedente}`
                const update = (changes: Partial<typeof value>) => setEntryFormState((current) => ({
                  ...current,
                  antecedentes: {
                    ...current.antecedentes,
                    [item.id_sub_antecedente]: { ...(current.antecedentes[item.id_sub_antecedente] ?? { checked: false, value: '' }), ...changes },
                  },
                }))
                return (
                  <div className="clinical-antecedent-item" key={item.id_sub_antecedente}>
                    <label htmlFor={id}><input id={id} type="checkbox" checked={value.checked} onChange={(event) => update({ checked: event.target.checked })} /> {item.det_sub_antecedente}</label>
                    {value.checked && (
                      <textarea aria-label={`Valor de ${item.det_sub_antecedente}`} value={value.value} maxLength={20000} rows={2} onChange={(event) => update({ value: event.target.value })} />
                    )}
                  </div>
                )
              })}
              </div>
            </fieldset>
            ))}
          </>}
      </section>
    )
  }

  function revisionSystemsCard(prefix: string): ReactNode {
    if (!pageMode) return null
    return (
      <section className="panel clinical-antecedents-card clinical-field-wide" aria-label="Revisión por sistemas">
        <div className="user-form-header"><h2>Revisión por sistemas</h2></div>
        {revisionSystemTypes.loading ? <p role="status">Consultando ítems de revisión…</p>
          : revisionSystemTypes.error ? (
            <div className="notice notice-error" role="alert">
              <span>No se pudieron consultar los ítems de revisión: {revisionSystemTypes.error}</span>
              <button type="button" className="text-button" onClick={revisionSystemTypes.reload}>Reintentar</button>
            </div>
          ) : !revisionSystemTypes.data?.length ? <p>No hay ítems de revisión por sistemas configurados.</p>
          : (
            <div className="clinical-antecedents-grid">
              {revisionSystemTypes.data.map((item) => {
                const value = entryForm.revision_sistemas[item.id_revision_sistema] ?? { checked: false, value: '' }
                const id = `${prefix}-revision-system-${item.id_revision_sistema}`
                return (
                  <div className="clinical-antecedent-item" key={item.id_revision_sistema}>
                    <label htmlFor={id}>
                      <input
                        id={id}
                        type="checkbox"
                        checked={value.checked}
                        onChange={(event) => updateRevisionSystem(item.id_revision_sistema, { checked: event.target.checked })}
                      />
                      {item.det_revision_sistemas}
                    </label>
                    {value.checked && (
                      <textarea
                        aria-label={`Medida de ${item.det_revision_sistemas}`}
                        value={value.value}
                        maxLength={255}
                        rows={2}
                        onChange={(event) => updateRevisionSystem(item.id_revision_sistema, { value: event.target.value })}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          )}
      </section>
    )
  }

  function measureSelector(prefix: string): ReactNode {
    if (measureTypes.loading) return <div className="notice" role="status">Consultando análisis de la cita…</div>
    if (measureTypes.error) return (
      <div className="notice notice-error" role="alert">
        <span>No se pudieron consultar los análisis: {measureTypes.error}</span>
        <button type="button" className="text-button" onClick={measureTypes.reload}>Reintentar</button>
      </div>
    )
    if (!measureTypes.data?.types.length) return (
      <p>{measureAppointmentId
        ? 'No hay análisis configurados para el tipo de cita seleccionado.'
        : 'No hay medidas configuradas para su especialidad.'}</p>
    )
    const usesDetail = measureTypes.data.mode === 'detalle'
    const groups = new Map<string, MeasureType[]>()
    for (const item of measureTypes.data.types) {
      groups.set(item.general, [...(groups.get(item.general) ?? []), item])
    }
    return (
      <>
        {[...groups.entries()].map(([general, items]) => (
          <div className="field clinical-field-wide" key={general}>
            <table className={`clinical-measure-table${usesDetail ? ' clinical-measure-table-detail' : ''}`}>
              <thead>
                <tr><th colSpan={usesDetail ? 2 : 3} className="clinical-measure-title">{general}</th></tr>
                {usesDetail ? <tr><th>Concepto</th><th>Detalle</th></tr> : <tr><th>Detalle</th><th>Ojo Derecho</th><th>Ojo Izquierdo</th></tr>}
              </thead>
              <tbody>
                {items.map((item) => {
                  const value = entryForm.medidas[item.id_hc_detalle]
                  const useVisualAcuityOptions = pageMode && !usesDetail && isDistanceVisualAcuity(item)
                  const eyeField = (field: 'derecho' | 'izquierdo', suffix: string) => {
                    const currentValue = value?.[field] ?? ''
                    const label = `${item.detalle} ojo ${field}`
                    const id = `${prefix}-${suffix}-${item.id_hc_detalle}`
                    if (!useVisualAcuityOptions) {
                      return <input aria-label={label} id={id} maxLength={20} value={currentValue} onChange={(event) => updateMeasure(item.id_hc_detalle, field, event.target.value)} />
                    }
                    return (
                      <select aria-label={label} id={id} value={currentValue} onChange={(event) => updateMeasure(item.id_hc_detalle, field, event.target.value)}>
                        <option value="">Seleccione</option>
                        {currentValue && !VISUAL_ACUITY_OPTIONS.includes(currentValue) && <option value={currentValue}>{currentValue} (valor anterior)</option>}
                        {VISUAL_ACUITY_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    )
                  }
                  return (
                    <tr key={item.id_hc_detalle}>
                      <td>{formatDistanceVisualAcuityLabel(item.detalle)}</td>
                      {usesDetail ? (
                        <td><textarea aria-label={`${item.detalle} detalle`} id={`${prefix}-detalle-${item.id_hc_detalle}`} maxLength={255} rows={3} value={value?.detalle ?? ''} onChange={(event) => updateMeasure(item.id_hc_detalle, 'detalle', event.target.value)} /></td>
                      ) : (
                        <>
                          <td>{eyeField('derecho', 'od')}</td>
                          <td>{eyeField('izquierdo', 'oi')}</td>
                        </>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ))}
      </>
    )
  }
  function diagSelector(_prefix: string): ReactNode {
    if (!access.createInModal) return null
    return (
      <SearchMultiSelect<DiagnosisOption>
        label="Diagnósticos (CIE)"
        endpoint="/clinical-records/diagnoses"
        selected={selectedDiags}
        onChange={(items) => { setSelectedDiags(items); setError(null) }}
        getId={(diag) => diag.id_diag}
        getCode={(diag) => diag.codigo}
        getName={(diag) => diag.titulo}
        emptyText="Aún no has seleccionado diagnósticos."
      />
    )
  }

  function cupSelector(_prefix: string): ReactNode {
    if (!access.createInModal) return null
    return (
      <SearchMultiSelect<CupOption>
        label="CUPS / Órdenes"
        endpoint="/clinical-records/cups"
        selected={selectedCups}
        onChange={(items) => { setSelectedCups(items); setError(null) }}
        getId={(cup) => cup.id_cup}
        getCode={(cup) => cup.codigo}
        getName={(cup) => cup.nombre}
        emptyText="Aún no has seleccionado órdenes."
      />
    )
  }

  const entryFormOpen = Boolean(selectedRecord) && entryRecordId !== null && (correctionEntry ? canEdit : canCreate)
  const entryFormNode = (
    <form className="user-form clinical-edit-form" onSubmit={saveEntry}>
      <div className="user-form-header">
        <span className="eyebrow">{correctionEntry ? `RECTIFICACIÓN DE NOTA #${correctionEntry.id_entries}` : 'NUEVA EVOLUCIÓN'}</span>
        <h2>{correctionEntry ? 'Registrar una rectificación' : 'Agregar atención'}</h2>
        <p>Los registros clínicos son inmutables. Al editar, el sistema conserva la nota original y guarda esta como una nueva rectificación.</p>
      </div>
      {entryFields(entryForm, updateEntry, 'edit', <>{revisionSystemsCard('edit')}{antecedentCard('edit')}{measureSelector('edit')}{diagSelector('edit')}{cupSelector('edit')}</>)}
      <div className="user-form-actions">
        <button className="button button-primary" type="submit" disabled={submitting || measureTypes.loading || Boolean(measureTypes.error) || antecedentSaveBlocked || revisionSystemsSaveBlocked}>{submitting ? 'Guardando…' : correctionEntry ? 'Guardar rectificación' : 'Agregar evolución'}</button>
        {access.createInModal && !correctionEntry && selectedRecord && (
          <button className="button button-primary" type="submit" data-finalize="true" disabled={submitting || measureTypes.loading || Boolean(measureTypes.error) || antecedentSaveBlocked || revisionSystemsSaveBlocked || !appointmentToFinalize(selectedRecord.id_patients)}>
            Finalizar consulta
          </button>
        )}
        <button className="button button-secondary" type="button" onClick={resetEntryForm}>Cancelar</button>
      </div>
    </form>
  )

  const selectedPatientName = selectedRecord
    ? `${selectedRecord.patient.nom_patients} ${selectedRecord.patient.ape_patients}`
    : ''

    
  return (
    <section className={pageMode ? 'consult-state' : undefined}>
      {pageMode && (
        <div className="consult-state-header">
          <div className="consult-state-header-actions">
            <button className="button button-secondary" type="button" onClick={() => navigate('/doctor/consult')}>
              ← Volver a consultas
            </button>
            <button
              className={`notice allergy-banner allergy-trigger ${allergies.error || activePatientAllergies.length ? 'notice-warning' : 'notice-success'}`}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={allergyModalOpen}
              onClick={() => {
                setAllergyError(null)
                setSelectedAllergyTypeId('')
                setAllergyModalOpen(true)
              }}
            >
              <span>
                {allergies.loading
                  ? 'Consultando alergias…'
                  : allergies.error
                    ? 'Error al consultar alergias'
                    : activePatientAllergies.length
                      ? `⚠ Alergias registradas (${activePatientAllergies.length})`
                      : 'Sin alergias registradas'}
              </span>
            </button>
          </div>
          {patientHeaderCard}
          <div className="appointment-row">
          {appointmentLogoType?.logo && (
            <div className="panel appointment-logo-card" aria-label="Logo del tipo de cita">
              <img
                src={`data:image/png;base64,${appointmentLogoType.logo}`}
                alt={`Logo de ${appointmentLogoType.nom_tipo_appointment.trim()}`}
              />
            </div>
          )}
          <div className="panel appointment-type-card" aria-label="Tipo de cita del paciente">
            <div className="user-form-header">
              <span className="eyebrow">CITA</span>
              <h2>Tipo de cita</h2>
            </div>
            {!hasPermission('appointments.view') ? (
              <p>No tienes permiso para consultar las citas.</p>
            ) : appointments.loading ? (
              <div className="notice" role="status">Consultando la cita…</div>
            ) : appointments.error ? (
              <div className="notice notice-error" role="alert">
                <span>No se pudo consultar la cita: {appointments.error}</span>
                <button type="button" className="text-button" onClick={appointments.reload}>Reintentar</button>
              </div>
            ) : (() => {
              const appointment = appointmentToFinalize(focusPatientId)
              if (!appointment) return <p>El paciente no tiene citas programadas.</p>
              const type = appointmentTypes.data?.find((item) => item.id_tipo_appointment === appointment.tipo_appointment)
              return (
                <>
                  {appointment.tipo_appointment == null ? (
                    <p>La cita no tiene un tipo registrado.</p>
                  ) : appointmentTypes.loading ? (
                    <div className="notice" role="status">Consultando el tipo de cita…</div>
                  ) : appointmentTypes.error ? (
                    <div className="notice notice-error" role="alert">
                      <span>No se pudo consultar el tipo de cita: {appointmentTypes.error}</span>
                      <button type="button" className="text-button" onClick={appointmentTypes.reload}>Reintentar</button>
                    </div>
                  ) : (
                    <p>{type?.nom_tipo_appointment ?? `Tipo de cita #${appointment.tipo_appointment} no encontrado.`}</p>
                  )}
                  <p className="muted">Cita #{appointment.id_appointments} · {formatDate(appointment.fecha_hora)}</p>
                  <p><strong>Tipo Consulta:</strong> {appointment.first_time === true ? 'Primera Vez' : appointment.first_time === false ? 'Seguimiento' : 'No registrado'}</p>
                </>
              )
            })()}
          </div>
          </div>
        </div>
      )}
      {!pageMode && role === 'doctor' && access.appointmentPatientAction && (
        <ResourceTable
          title="Mis citas programadas"
          description="Citas asignadas a tu agenda, ordenadas por fecha."
          resource={scheduledAppointments}
          columns={[
            { key: 'id_appointments', label: 'Cita', render: (value, row) => (
              <button
                className="text-button"
                type="button"
                aria-haspopup="dialog"
                aria-label={`Cambiar estado de la cita ${String(value)}`}
                onClick={() => openStatusModal(row as unknown as DoctorAppointment)}
              >
                {String(value)}
              </button>
            ) },
            { key: 'paciente', label: 'Paciente', render: (value, row) => (
              <button
                className="text-button"
                type="button"
                onClick={() => openAppointmentPatient(Number(row.id_patients), Number(row.id_appointments))}
                disabled={
                  resource.loading
                  || Boolean(resource.error)
                  || appointments.loading
                  || !Number.isInteger(Number(row.id_patients))
                  || Number(row.id_patients) <= 0
                  || (!resource.data?.some((record) => record.id_patients === Number(row.id_patients)) && !canCreate)
                }
                aria-label={`${resource.data?.some((record) => record.id_patients === Number(row.id_patients)) ? 'Ver historia clínica de' : 'Crear historia clínica para'} ${String(value ?? 'paciente')}`}
              >
                {String(value ?? '—')}
              </button>
            ) },
            { key: 'fecha_hora', label: 'Fecha y hora', render: (value) => value ? formatDate(String(value)) : '—' },
            { key: 'nom_estado', label: 'Estado' },
            { key: 'fec_ingreso', label: 'Fecha de ingreso', render: (value) => value ? formatDate(String(value)) : '—' },
            { key: 'fec_dilatacion', label: 'Hora de dilatación', render: (value, row) => {
              if (!value) return '—'
              const overdue = row.nom_estado === 'EN SALA DE ESPERA'
                && now - new Date(String(value)).getTime() > DILATION_ALERT_MS
              const text = formatDate(String(value))
              return overdue ? <span className="priority-badge priority-high">{text}</span> : text
            } },
            { key: 'prioridad', label: 'Prioridad', render: (value) => value === true
              ? <span className="priority-badge priority-high">Prioritaria</span>
              : value === false ? 'Normal' : '—' },
            { key: 'discapacidad', label: 'Discapacidad', render: (value) => value === true
              ? <span className="priority-badge priority-high">Sí</span>
              : 'No' },
          ]}
          pageSize={5}
          emptyMessage="No tienes citas programadas."
        />
      )}
      {!pageMode && <ResourceTable
        title={access.title}
        description={canWrite
          ? `Consulta las ${access.pluralEntityName} de tus pacientes, registra atenciones y rectifica notas mediante una nueva entrada.`
          : access.readOnlyDescription}
        resource={visibleResource}
        columns={[
          { key: 'id_clinic', label: 'Historia' },
          { key: 'patient', label: 'Paciente', render: (value, row) => {
            const patient = value as PatientOption | undefined
            if (!patient) return '—'
            const name = `${patient.nom_patients} ${patient.ape_patients}`
            if (!access.createInModal) return name
            return (
              <button
                className="text-button"
                type="button"
                aria-haspopup="dialog"
                aria-label={`Ver historia clínica de ${name}`}
                onClick={() => {
                  if (access.statePath) {
                    navigate(`${access.statePath}/${(row as unknown as ClinicalRecord).id_patients}`)
                    return
                  }
                  setSelectedRecord(row as unknown as ClinicalRecord)
                  resetEntryForm()
                }}
              >
                {name}
              </button>
            )
          } },
          { key: 'patient', label: 'Identificación', render: (value) => (value as PatientOption | undefined)?.ced_patients ?? '—' },
          { key: 'doctor', label: 'Médico tratante', render: (value) => {
            const doctor = value as ClinicalRecord['doctor'] | undefined
            return doctor ? `${doctor.nom_doctors} ${doctor.ape_doctors}` : '—'
          } },
          { key: 'fec_creacion', label: 'Apertura', render: (value) => value ? formatDate(String(value)) : '—' },
          { key: 'activo', label: 'Estado', render: (value) => value === true ? 'Activa' : 'Archivada' },
          { key: 'total_entradas', label: 'Notas', render: (value) => Number(value ?? 0) },
        ]}
        pageSize={5}
        emptyMessage={access.filterToScheduledPatients
          ? 'No hay historias clínicas de pacientes con citas programadas.'
          : `No hay ${access.pluralEntityName} disponibles.`}
        headerAction={canCreate && !access.createInModal ? (
          <button className="button button-primary" type="button" onClick={() => {
            setCreateOpen((open) => !open)
            setError(null)
            setNotice(null)
          }}>
            {createOpen ? 'Cancelar' : `Nueva ${access.entityName}`}
          </button>
        ) : undefined}
        actions={(row) => {
          const record = row as unknown as ClinicalRecord
          return (
            <div className="table-actions">
              <button type="button" className="action-button action-button-edit" onClick={() => {
                setSelectedRecord(record)
                resetEntryForm()
              }}>
                {canEdit ? 'Ver / editar' : 'Ver'}
              </button>
              {canArchive && record.activo && (
                <button type="button" className="action-button action-button-delete" onClick={() => void archiveRecord(record)}>
                  Archivar
                </button>
              )}
              {canArchive && !record.activo && (
                <button type="button" className="action-button action-button-toggle" onClick={() => void restoreRecord(record)}>
                  Restaurar
                </button>
              )}
            </div>
          )
        }}
      />}

      {error && !anyModalOpen && !pageMode && <div className="notice notice-error clinical-feedback" role="alert"><strong>Error.</strong><span>{error}</span></div>}
      {notice && <div className="notice notice-success clinical-feedback" role="status">{notice}</div>}

      {pageMode && allergyModalOpen && (
        <div
          className="modal-backdrop allergy-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAllergyModal()
          }}
        >
          <div className="panel user-form-panel modal-dialog allergy-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="patient-allergy-title">
            <div className="user-form-header">
              <span className="eyebrow">ALERGIAS DEL PACIENTE</span>
              <h2 id="patient-allergy-title">Alergias del paciente</h2>
              <p>{headerPatient ? `${headerPatient.nom_patients} ${headerPatient.ape_patients}` : `Paciente #${allergyPatientId}`}</p>
            </div>
            {allergies.loading ? (
              <div className="notice" role="status">Consultando alergias registradas…</div>
            ) : allergies.error ? (
              <div className="notice notice-error" role="alert">
                <span>No se pudieron consultar las alergias: {allergies.error}</span>
                <button className="text-button" type="button" onClick={allergies.reload}>Reintentar</button>
              </div>
            ) : activePatientAllergies.length ? (
              <div className="patient-allergy-list">
                <strong>Alergias activas</strong>
                <ul>
                  {activePatientAllergies.map((allergy) => (
                    <li key={allergy.id_alergia}>{allergy.nom_tipo_alergia ?? 'Tipo de alergia sin nombre'}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="muted">El paciente no tiene alergias activas registradas.</p>
            )}
            {canCreate && (allergyTypes.loading ? (
              <div className="notice" role="status">Consultando tipos de alergia…</div>
            ) : allergyTypes.error ? (
              <div className="notice notice-error" role="alert">
                <span>No se pudieron cargar los tipos de alergia: {allergyTypes.error}</span>
                <button className="text-button" type="button" onClick={allergyTypes.reload}>Reintentar</button>
              </div>
            ) : !availableAllergyTypes.length ? (
              <div className="notice notice-warning" role="status">
                {allergyTypes.data?.some((type) => type.activo)
                  ? 'Todos los tipos de alergia activos ya están asociados al paciente.'
                  : 'No hay tipos de alergia activos disponibles.'}
              </div>
            ) : null)}
            {canCreate && allergyError && <div className="notice notice-error" role="alert">{allergyError}</div>}
            {canCreate && <form className="user-form" onSubmit={associateAllergy}>
              <div className="field">
                <label htmlFor="consult-allergy-type">Tipo de alergia</label>
                <select
                  id="consult-allergy-type"
                  value={selectedAllergyTypeId}
                  onChange={(event) => {
                    setSelectedAllergyTypeId(event.target.value)
                    setAllergyError(null)
                  }}
                  required
                  disabled={allergySubmitting || allergies.loading || Boolean(allergies.error) || allergyTypes.loading || Boolean(allergyTypes.error) || !availableAllergyTypes.length}
                >
                  <option value="">Seleccione un tipo</option>
                  {availableAllergyTypes.map((type) => (
                    <option key={type.id_tipo_alergia} value={type.id_tipo_alergia}>{type.nom_tipo_alergia}</option>
                  ))}
                </select>
              </div>
              <div className="user-form-actions">
                <button className="button button-secondary" type="button" onClick={closeAllergyModal} disabled={allergySubmitting}>Cancelar</button>
                <button
                  className="button button-primary"
                  type="submit"
                  disabled={allergySubmitting || allergies.loading || Boolean(allergies.error) || allergyTypes.loading || Boolean(allergyTypes.error) || !availableAllergyTypes.length || !selectedAllergyTypeId}
                >
                  {allergySubmitting ? 'Guardando…' : 'Asociar alergia'}
                </button>
              </div>
            </form>}
            {!canCreate && (
              <div className="user-form-actions">
                <button className="button button-secondary" type="button" onClick={closeAllergyModal}>Cerrar</button>
              </div>
            )}
          </div>
        </div>
      )}

      {createOpen && canCreate && (
        <div
          className={asModal ? 'modal-backdrop' : undefined}
          onMouseDown={asModal ? (event) => { if (event.target === event.currentTarget) closeCreate() } : undefined}
        >
        <div
          className={`panel user-form-panel clinical-form-panel${asModal ? ' modal-dialog' : ''}`}
          ref={createPanelRef}
          role={asModal ? 'dialog' : undefined}
          aria-modal={asModal ? true : undefined}
          aria-label={asModal ? `Nueva ${access.entityName}` : undefined}
        >
          {!pageMode && allergyBanner}
          <div className="user-form-header clinical-create-heading">
            <div>
              <span className="eyebrow">NUEVA {access.entityName.toLocaleUpperCase('es-CO')}</span>
              <h2>Registrar {access.entityName} y primera atención</h2>
              <p>{access.createDescription}</p>
              {selectedPatient && !pageMode && (
                <p className="clinical-patient-summary">
                  Paciente: {selectedPatient.nom_patients} {selectedPatient.ape_patients}
                  {' · '}Identificación: {selectedPatient.ced_patients}
                  {' · '}Edad: {selectedPatient.edad} {selectedPatient.edad === 1 ? 'año' : 'años'}
                  {' · '}Género: {selectedPatient.nom_sexo}
                </p>
              )}
            </div>
          </div>
          {patients.error && <div className="notice notice-error" role="alert"><span>No se pudieron cargar los pacientes: {patients.error}</span><button type="button" className="text-button" onClick={patients.reload}>Reintentar</button></div>}
          {error && access.createInModal && <div className="notice notice-error" role="alert"><strong>Error.</strong><span>{error}</span></div>}
          <form className="user-form" onSubmit={createHistory}>
            {!access.createInModal && (
              <div className="field">
                <label htmlFor="history-patient">Paciente</label>
                <select id="history-patient" value={patientId} onChange={(event) => setPatientId(event.target.value)} required disabled={patientOptionsLoading || Boolean(patients.error) || !assignedPatients.length}>
                  <option value="">{assignedPatients.length || patientOptionsLoading ? 'Seleccione un paciente' : 'No tienes pacientes con cita asignada'}</option>
                  {assignedPatients.map((patient) => (
                    <option key={patient.id_patients} value={patient.id_patients}>
                      {patient.ced_patients} · {patient.nom_patients} {patient.ape_patients}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {entryFields(entryForm, updateEntry, 'initial', <>{revisionSystemsCard('initial')}{antecedentCard('initial')}{measureSelector('initial')}{diagSelector('initial')}{cupSelector('initial')}</>)}
            <div className="user-form-actions">
              <button className="button button-primary" type="submit" disabled={submitting || measureTypes.loading || Boolean(measureTypes.error) || antecedentSaveBlocked || revisionSystemsSaveBlocked || patientOptionsLoading || Boolean(patients.error) || !selectedPatient}>{submitting ? 'Guardando…' : pageMode ? 'Guardar' : `Crear ${access.entityName}`}</button>
              {access.createInModal && (
                <button className="button button-primary" type="submit" data-finalize="true" disabled={submitting || measureTypes.loading || Boolean(measureTypes.error) || antecedentSaveBlocked || revisionSystemsSaveBlocked || patientOptionsLoading || Boolean(patients.error) || !selectedPatient || !appointmentToFinalize()}>
                  Finalizar consulta
                </button>
              )}
              <button className="button button-secondary" type="button" onClick={closeCreate}>Cancelar</button>
            </div>
          </form>
        </div>
        </div>
      )}

      {statusAppointment && (
        <div className="modal-backdrop status-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !statusSubmitting) closeStatusModal() }}>
          <div className="panel user-form-panel modal-dialog status-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="appointment-status-title">
            <div className="user-form-header">
              <span className="eyebrow">ESTADO DE LA CITA</span>
              <h2 id="appointment-status-title">Cita #{statusAppointment.id_appointments} — {statusAppointment.paciente ?? 'Paciente'}</h2>
              <p>Fecha y hora: {formatDate(statusAppointment.fecha_hora)}</p>
            </div>
            {statusError && <div className="notice notice-error" role="alert"><strong>Error.</strong><span>{statusError}</span></div>}
            {statusAppointment.nom_estado !== WAITING_ROOM_STATE && (
              <div className="notice notice-warning" role="note">
                <span>Solo se puede cambiar a {ATTENDED_STATE} una cita que está {WAITING_ROOM_STATE.toLocaleLowerCase('es-CO')}. Estado actual: {statusAppointment.nom_estado}.</span>
              </div>
            )}
            <form className="user-form" onSubmit={changeAppointmentStatus}>
              <div className="field">
                <label htmlFor="appointment-new-status">Estado</label>
                <select
                  id="appointment-new-status"
                  value={newStatus}
                  onChange={(event) => setNewStatus(event.target.value)}
                  disabled={statusSubmitting || statusAppointment.nom_estado !== WAITING_ROOM_STATE}
                >
                  <option value={statusAppointment.nom_estado}>{statusAppointment.nom_estado}</option>
                  {statusAppointment.nom_estado === WAITING_ROOM_STATE && <option value={ATTENDED_STATE}>{ATTENDED_STATE}</option>}
                </select>
              </div>
              <div className="user-form-actions">
                <button className="button button-secondary" type="button" onClick={closeStatusModal} disabled={statusSubmitting}>Cancelar</button>
                <button
                  className="button button-primary"
                  type="submit"
                  disabled={statusSubmitting || statusAppointment.nom_estado !== WAITING_ROOM_STATE || newStatus !== ATTENDED_STATE}
                >
                  {statusSubmitting ? 'Guardando…' : 'Guardar estado'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div
          className={asModal ? 'modal-backdrop' : undefined}
          onMouseDown={asModal ? (event) => { if (event.target === event.currentTarget && !submitting) closeDetail() } : undefined}
        >
        <div
          className={`panel user-form-panel clinical-detail-panel${asModal ? ' modal-dialog' : ''}`}
          ref={detailPanelRef}
          role={asModal ? 'dialog' : undefined}
          aria-modal={asModal ? true : undefined}
          aria-label={asModal ? `${access.entityName} de ${selectedPatientName}` : undefined}
        >
          {!pageMode && allergyBanner}
          {error && access.createInModal && <div className="notice notice-error" role="alert"><strong>Error.</strong><span>{error}</span></div>}
          <div className="user-form-header clinical-detail-heading">
            <div>
              <span className="eyebrow">{access.entityName.toLocaleUpperCase('es-CO')} #{selectedRecord.id_clinic}</span>
              <h2>{pageMode ? 'Historia clínica' : selectedPatientName}</h2>
              {!pageMode && (
              <p>
                Identificación {selectedRecord.patient.ced_patients}
                {' · '}Edad: {selectedRecord.patient.edad} {selectedRecord.patient.edad === 1 ? 'año' : 'años'}
                {' · '}Género: {selectedRecord.patient.nom_sexo}
                {' · '}Tratante: {selectedRecord.doctor.nom_doctors} {selectedRecord.doctor.ape_doctors}
              </p>
              )}
            </div>
            {!pageMode && <button className="button button-secondary" type="button" onClick={closeDetail}>Cerrar</button>}
          </div>

          {canCreate && selectedRecord.activo && entryRecordId === null && (
            <div className="user-form-actions clinical-entry-actions">
              <button className="button button-primary" type="button" onClick={() => startNewEntry(selectedRecord)}>Nueva evolución</button>
            </div>
          )}

          {canWrite && selectedRecord.entries.length === 0 && (
            <div className="notice notice-warning">No se recibieron notas para esta historia. Solo las cuentas médicas vinculadas pueden consultar el contenido clínico.</div>
          )}

          {entryFormOpen && access.createInModal && entryFormNode}

          <div className="clinical-entry-list">
            {selectedRecord.entries.map((entry) => (
              <article className="clinical-entry" key={entry.id_entries}>
                <div className="clinical-entry-heading">
                  <div><strong>{entry.motivo_consulta}</strong><span>{formatDate(entry.fec_entrada)} · {entry.medico} · {entry.nom_espect}</span></div>
                  {entry.id_entries_rectifica && <span className="clinical-correction-pill">Rectifica nota #{entry.id_entries_rectifica}</span>}
                  {canEdit && selectedRecord.activo && (
                    <button type="button" className="action-button action-button-edit" onClick={() => startCorrection(selectedRecord, entry)}>Editar / rectificar</button>
                  )}
                </div>
                <dl className="clinical-entry-fields">
                  {entry.peso != null && <div><dt>Peso</dt><dd>{entry.peso} kg</dd></div>}
                  {entry.talle != null && <div><dt>Talle</dt><dd>{entry.talle} cm</dd></div>}
                  {entry.pio_od != null && <div><dt>PIO OD</dt><dd>{entry.pio_od} mmHg</dd></div>}
                  {entry.pio_oi != null && <div><dt>PIO OI</dt><dd>{entry.pio_oi} mmHg</dd></div>}
                  {(entry.antecedentes ?? []).filter((item) => item.checked).length > 0 && (
                    <div><dt>Antecedentes</dt><dd>{(entry.antecedentes ?? []).filter((item) => item.checked).map((item) => (
                      <div key={item.id_cli_entries_antecedente}>{item.det_cli_antecedente} · {item.det_sub_antecedente}: {item.medida_cli_antecedente || '—'}</div>
                    ))}</dd></div>
                  )}
                  {(entry.revision_sistemas ?? []).filter((item) => item.checked).length > 0 && (
                    <div><dt>Revisión por sistemas</dt><dd>{(entry.revision_sistemas ?? []).filter((item) => item.checked).map((item) => (
                      <div key={item.id_revision_sistema}>{item.det_revision_sistemas}: {item.medida_revision || '—'}</div>
                    ))}</dd></div>
                  )}
                  {[...new Set((entry.medidas ?? []).map((m) => m.general ?? 'Medidas'))].map((general) => (
                    <div key={general}>
                      <dt>{general}</dt>
                      <dd>
                        <table className={`clinical-measure-table${entry.measure_mode === 'detalle' ? ' clinical-measure-table-detail' : ''}`}>
                          <thead>{entry.measure_mode === 'detalle'
                            ? <tr><th>Concepto</th><th>Detalle</th></tr>
                            : <tr><th>DETALLE</th><th>Ojo Derecho</th><th>Ojo Izquierdo</th></tr>}</thead>
                          <tbody>
                            {(entry.medidas ?? []).filter((m) => (m.general ?? 'Medidas') === general).map((m) => (
                              <tr key={m.id_hc_medida}>
                                {entry.measure_mode === 'detalle' ? (
                                  <>
                                    <td>{formatDistanceVisualAcuityLabel(m.detalle_medida ?? '')}</td>
                                    <td>{m.detalle || '-'}
                                      {(m.derecho || m.izquierdo || m.det_derecho || m.det_izquierdo) && (
                                        <div>Datos oculares anteriores: derecho {m.derecho || '-'}{m.det_derecho ? ` (${m.det_derecho})` : ''}; izquierdo {m.izquierdo || '-'}{m.det_izquierdo ? ` (${m.det_izquierdo})` : ''}</div>
                                      )}
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td>{formatDistanceVisualAcuityLabel(m.detalle_medida ?? '')}{m.detalle && <div>Detalle adicional: {m.detalle}</div>}</td>
                                    <td>{m.derecho ?? '-'}{m.det_derecho && <div>Detalle: {m.det_derecho}</div>}</td>
                                    <td>{m.izquierdo ?? '-'}{m.det_izquierdo && <div>Detalle: {m.det_izquierdo}</div>}</td>
                                  </>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </dd>
                    </div>
                  ))}
                  {entry.enfermedad_actual && <div><dt>Enfermedad actual</dt><dd>{entry.enfermedad_actual}</dd></div>}
                  {(entry.diagnosticos ?? []).length > 0 && (
                    <div>
                      <dt>Diagnósticos (CIE)</dt>
                      <dd>{(entry.diagnosticos ?? []).map((diag) => `${diag.codigo} · ${diag.diagnostico}`).join('; ')}</dd>
                    </div>
                  )}
                  {entry.recomendaciones && <div><dt>Recomendaciones</dt><dd>{entry.recomendaciones}</dd></div>}
                  {entry.plan && <div><dt>Plan</dt><dd>{entry.plan}</dd></div>}
                  {entry.formulacion && <div><dt>Formulación</dt><dd>{entry.formulacion}</dd></div>}
                  {entry.notas && <div><dt>Notas</dt><dd>{entry.notas}</dd></div>}
                </dl>
              </article>
            ))}
          </div>

          {entryFormOpen && !access.createInModal && entryFormNode}
        </div>
        </div>
      )}
    </section>
  )
}

function entryFields(
  form: EntryForm,
  update: (field: keyof EntryForm, value: string) => void,
  prefix: string,
  extra?: ReactNode,
) {
  return (
    <div className="clinical-form-grid">
      <div className="clinical-field-wide clinical-vitals-row">
        <div className="field">
          <label htmlFor={`${prefix}-motivo`}>Motivo de consulta</label>
          <textarea id={`${prefix}-motivo`} value={form.motivo_consulta} onChange={(event) => update('motivo_consulta', event.target.value)} maxLength={10000} required rows={3} />
        </div>
        <div className="clinical-vitals-fields">
          <div className="field">
            <label htmlFor={`${prefix}-weight`}>Peso (kg)</label>
            <input id={`${prefix}-weight`} type="number" inputMode="decimal" min="0" max="1000" step="0.01" value={form.peso} onChange={(event) => update('peso', event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`${prefix}-height`}>Talla (cm)</label>
            <input id={`${prefix}-height`} type="number" inputMode="decimal" min="0" max="300" step="0.1" value={form.talle} onChange={(event) => update('talle', event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`${prefix}-pio-od`}>PIO OD (mmHg)</label>
            <input id={`${prefix}-pio-od`} type="number" inputMode="decimal" min="0" max="100" step="0.1" value={form.pio_od} onChange={(event) => update('pio_od', event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`${prefix}-pio-oi`}>PIO OI (mmHg)</label>
            <input id={`${prefix}-pio-oi`} type="number" inputMode="decimal" min="0" max="100" step="0.1" value={form.pio_oi} onChange={(event) => update('pio_oi', event.target.value)} />
          </div>
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${prefix}-exam`}>Enfermedad actual</label>
        <textarea id={`${prefix}-exam`} value={form.enfermedad_actual} onChange={(event) => update('enfermedad_actual', event.target.value)} maxLength={20000} rows={3} />
      </div>
      <div className="field">
        <label htmlFor={`${prefix}-diagnosis`}>Recomendaciones</label>
        <textarea id={`${prefix}-diagnosis`} value={form.recomendaciones} onChange={(event) => update('recomendaciones', event.target.value)} maxLength={20000} rows={3} />
      </div>
      {extra}
      <div className="field">
        <label htmlFor={`${prefix}-plan`}>Plan</label>
        <textarea id={`${prefix}-plan`} value={form.plan} onChange={(event) => update('plan', event.target.value)} maxLength={20000} rows={3} />
      </div>
      <div className="field">
        <label htmlFor={`${prefix}-formulation`}>Formulación</label>
        <textarea id={`${prefix}-formulation`} value={form.formulacion} onChange={(event) => update('formulacion', event.target.value)} maxLength={20000} rows={3} />
      </div>
      <div className="field clinical-field-wide">
        <label htmlFor={`${prefix}-notes`}>Notas adicionales</label>
        <textarea id={`${prefix}-notes`} value={form.notas} onChange={(event) => update('notas', event.target.value)} maxLength={20000} rows={3} />
      </div>
    </div>
  )
}
