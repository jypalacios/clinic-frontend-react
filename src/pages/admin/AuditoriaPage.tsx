import { useResource } from '../../api/hooks'
import { ResourceTable } from '../../components/ResourceTable'

interface JobLog {
  id_log: number
  job_name: string
  inicio: string
  fin: string | null
  inicio_bogota: string
  fin_bogota: string | null
  duracion: string | null
  duracion_seg: number | null
  filas_afectadas: number | null
  estado: string
  exitoso: boolean
  detalle: string | null
  es_ultima_ejecucion: boolean
}

interface AuditLog {
  id_logs: number
  timestamp: string
  user_id: number | null
  usuario: string | null
  nombre_usuario: string | null
  nom_role: string | null
  accion: string
  ip: string | null
  detalle: Record<string, unknown> | null
}

function formatDate(value: unknown): string {
  if (typeof value !== 'string') return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

function formatDetails(value: unknown): string {
  if (typeof value === 'string') return value.trim() || '—'
  if (!value || typeof value !== 'object') return '—'
  return JSON.stringify(value)
}

function formatBoolean(value: unknown): string {
  if (value === true) return 'Sí'
  if (value === false) return 'No'
  return '—'
}

function formatSeconds(value: unknown): string {
  if (typeof value !== 'number') return '—'
  return `${value.toLocaleString('es-CO', { maximumFractionDigits: 3 })} s`
}

export function AuditoriaPage() {
  const auditLogs = useResource<AuditLog[]>('/audit')
  const jobLogs = useResource<JobLog[]>('/audit/jobs')

  return (
    <>
      <ResourceTable
        title="Auditoría"
        description="Seguimiento de actividad y cambios realizados en el sistema."
        resource={auditLogs}
        columns={[
          { key: 'timestamp', label: 'Fecha y hora', render: formatDate },
          { key: 'accion', label: 'Acción' },
          { key: 'nombre_usuario', label: 'Usuario' },
          { key: 'nom_role', label: 'Rol' },
          { key: 'ip', label: 'IP' },
          { key: 'detalle', label: 'Detalle', render: formatDetails },
        ]}
        emptyMessage="No hay registros de auditoría."
        pageSize={20}
      />
      <ResourceTable
        title="Ejecuciones de jobs"
        description="Historial de ejecuciones de trabajos programados."
        resource={jobLogs}
        columns={[
          { key: 'inicio_bogota', label: 'Inicio', render: formatDate },
          { key: 'job_name', label: 'Job' },
          { key: 'estado', label: 'Estado' },
          { key: 'exitoso', label: 'Exitoso', render: formatBoolean },
          { key: 'duracion_seg', label: 'Duración', render: formatSeconds },
          { key: 'filas_afectadas', label: 'Filas afectadas' },
          { key: 'es_ultima_ejecucion', label: 'Última ejecución', render: formatBoolean },
          { key: 'detalle', label: 'Detalle', render: formatDetails },
        ]}
        emptyMessage="No hay ejecuciones de jobs registradas."
        pageSize={20}
      />
    </>
  )
}
