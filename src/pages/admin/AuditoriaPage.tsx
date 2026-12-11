import { useResource } from '../../api/hooks'
import { ResourceTable } from '../../components/ResourceTable'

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
  if (!value || typeof value !== 'object') return '—'
  return JSON.stringify(value)
}

export function AuditoriaPage() {
  const auditLogs = useResource<AuditLog[]>('/audit')

  return (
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
  )
}
