import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { apiRequest } from '../../api/client'
import { useResource } from '../../api/hooks'
import { useAuth } from '../../auth/AuthContext'

interface AppointmentType {
  id_tipo_appointment: number
  nom_tipo_appointment: string
}

interface Detail {
  id_hc_detalle: number
  id_hc_general: number
  detalle: string
  general?: string
  activo: boolean
}

interface Group {
  id_hcgeneral: number
  det_hcgeneral: string
  id_espect: number
  activo: boolean
}

interface Assignment {
  id_hc_appointment: number
  id_tipo_appointment: number
  id_hc_detalle: number
  det_hc_general: string
}

function statusPill(value: unknown) {
  return value === true
    ? <span className="status-pill status-active">Activo</span>
    : <span className="status-pill status-inactive">Inactivo</span>
}

const analysisTabs = [
  { id: 'groups', label: 'Grupos' },
  { id: 'details', label: 'Detalles' },
  { id: 'associations', label: 'Asociaciones' },
] as const

type AnalysisTab = typeof analysisTabs[number]['id']

function CreateDetailModal({ types, groups, initialTypeId, initialGroupId, onClose, onCreated }: {
  types: AppointmentType[]
  groups: Group[]
  initialTypeId: string
  initialGroupId: string
  onClose: () => void
  onCreated: (typeId: string, groupId: string) => void
}) {
  const [typeId, setTypeId] = useState(initialTypeId)
  const [groupId, setGroupId] = useState(initialGroupId)
  const [detail, setDetail] = useState('')
  const [active, setActive] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await apiRequest('/analysis/details', {
        method: 'POST',
        body: JSON.stringify({
          id_tipo_appointment: Number(typeId),
          id_hc_general: Number(groupId),
          detalle: detail.trim(),
          activo: active,
        }),
      })
      onCreated(typeId, groupId)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible crear el detalle.')
    } finally {
      setSubmitting(false)
    }
  }



  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}>
      <div className="panel user-form-panel modal-dialog" role="dialog" aria-modal="true" aria-labelledby="create-analysis-detail-title" onKeyDown={(event) => {
        if (event.key === 'Escape' && !submitting) onClose()
      }}>
        <div className="user-form-header">
          <div>
            <h2 id="create-analysis-detail-title">Nuevo detalle de análisis</h2>
            <p>El detalle se creará en el grupo y se asociará al tipo de cita seleccionado.</p>
          </div>
        </div>
        {error && <div className="notice notice-error" role="alert">{error}</div>}
        <form className="user-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="new-analysis-type">Tipo de cita</label>
            <select id="new-analysis-type" value={typeId} onChange={(event) => { setTypeId(event.target.value); setGroupId('') }} required disabled={submitting} autoFocus>
              <option value="">Selecciona un tipo de cita</option>
              {types.map((type) => <option key={type.id_tipo_appointment} value={type.id_tipo_appointment}>{type.nom_tipo_appointment}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="new-analysis-group">Grupo de análisis</label>
            <select id="new-analysis-group" value={groupId} onChange={(event) => setGroupId(event.target.value)} required disabled={!typeId || submitting}>
              <option value="">Selecciona un grupo</option>
              {groups.filter((group) => group.activo).map((group) => <option key={group.id_hcgeneral} value={group.id_hcgeneral}>{group.det_hcgeneral}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="new-analysis-detail">Detalle de análisis</label>
            <input id="new-analysis-detail" value={detail} onChange={(event) => setDetail(event.target.value)} maxLength={255} required disabled={!groupId || submitting} />
          </div>
          <label className="checkbox-field">
            <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} disabled={submitting} />
            Activo
          </label>
          <div className="user-form-actions">
            <button className="button button-secondary" type="button" onClick={onClose} disabled={submitting}>Cancelar</button>
            <button className="button button-primary" type="submit" disabled={!typeId || !groupId || !detail.trim() || submitting}>
              {submitting ? 'Guardando…' : 'Crear y asociar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AssignmentsTable({ typeId, groupId, canManage, submitting, onEdit }: {
  typeId: string
  groupId: string
  canManage: boolean
  submitting: boolean
  onEdit: (id: number, detailId: number) => void
}) {
  const assignments = useResource<Assignment[]>(`/analysis/assignments?type_id=${encodeURIComponent(typeId)}&group_id=${encodeURIComponent(groupId)}`)
  return (
    assignments.error ? (
      <div className="notice notice-error" role="alert">No se pudieron cargar las asociaciones: {assignments.error}</div>
    ) : assignments.loading || assignments.data === null ? (
      <p className="muted">Cargando asociaciones…</p>
    ) : assignments.data.length === 0 ? (
      <p className="muted">No hay detalles asociados a este tipo de cita y grupo.</p>
    ) : (
      <div className="table-scroll">
        <table>
          <thead><tr><th>Detalle de historia clínica</th>{canManage && <th className="actions-column">Acciones</th>}</tr></thead>
          <tbody>{assignments.data.map((row) => (
            <tr key={row.id_hc_appointment}>
              <td>{row.det_hc_general}</td>
              {canManage && (
                <td className="actions-cell">
                  <button className="action-button action-button-edit" type="button" disabled={submitting} onClick={() => onEdit(row.id_hc_appointment, row.id_hc_detalle)}>
                    Editar
                  </button>
                </td>
              )}
            </tr>
          ))}</tbody>
        </table>
      </div>
    )
  )
}

export function AnalysisPage() {
  const { hasPermission } = useAuth()
  const canManage = hasPermission('analysis.manage')
  const types = useResource<AppointmentType[]>('/analysis/types')
  const groups = useResource<Group[]>('/analysis/groups')
  const details = useResource<Detail[]>('/analysis/details')
  const [typeId, setTypeId] = useState('')
  const [groupId, setGroupId] = useState('')
  const [revision, setRevision] = useState(0)
  const [detailId, setDetailId] = useState('')
  const [detailName, setDetailName] = useState('')
  const [detailActive, setDetailActive] = useState(true)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [creatingDetail, setCreatingDetail] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<AnalysisTab>('groups')

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % analysisTabs.length
    else if (event.key === 'ArrowLeft') next = (index + analysisTabs.length - 1) % analysisTabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = analysisTabs.length - 1
    else return
    event.preventDefault()
    setActiveTab(analysisTabs[next].id)
    document.getElementById(`analysis-tab-${analysisTabs[next].id}`)?.focus()
  }

  function changeType(value: string) {
    setTypeId(value)
    setGroupId('')
    setDetailId('')
    setDetailName('')
    setDetailActive(true)
    setEditingId(null)
    setError(null)
    setFeedback(null)
  }

  function changeGroup(value: string) {
    setGroupId(value)
    setDetailId('')
    setDetailName('')
    setDetailActive(true)
    setError(null)
    setFeedback(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    setFeedback(null)
    try {
      if (editingId !== null) {
        await apiRequest(`/analysis/details/${Number(detailId)}`, {
          method: 'PUT',
          body: JSON.stringify({
            id_hc_general: Number(groupId),
            detalle: detailName.trim(),
            activo: detailActive,
          }),
        })
      }
      await apiRequest(
        editingId === null ? '/analysis/assignments' : `/analysis/assignments/${editingId}`,
        {
          method: editingId === null ? 'POST' : 'PUT',
          body: JSON.stringify({ id_tipo_appointment: Number(typeId), id_hc_detalle: Number(detailId) }),
        },
      )
      setFeedback(editingId === null ? 'Asociación creada correctamente.' : 'Asociación actualizada correctamente.')
      setDetailId('')
      setDetailName('')
      setDetailActive(true)
      setEditingId(null)
      setRevision((value) => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible guardar la asociación.')
    } finally {
      setSubmitting(false)
    }
  }

  async function toggleGroup(group: Group) {
    setSubmitting(true)
    setError(null)
    setFeedback(null)
    try {
      await apiRequest(`/analysis/groups/${group.id_hcgeneral}`, {
        method: 'PUT',
        body: JSON.stringify({ activo: !group.activo }),
      })
      setFeedback(group.activo ? 'Grupo desactivado correctamente.' : 'Grupo activado correctamente.')
      groups.reload()
      details.reload()
      setRevision((value) => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible cambiar el estado del grupo.')
    } finally {
      setSubmitting(false)
    }
  }

  async function toggleDetail(detail: Detail) {
    setSubmitting(true)
    setError(null)
    setFeedback(null)
    try {
      await apiRequest(`/analysis/details/${detail.id_hc_detalle}`, {
        method: 'PUT',
        body: JSON.stringify({ activo: !detail.activo }),
      })
      setFeedback(detail.activo ? 'Detalle desactivado correctamente.' : 'Detalle activado correctamente.')
      details.reload()
      setRevision((value) => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible cambiar el estado del detalle.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <span className="eyebrow">GESTIÓN CLÍNICA</span>
          <h1>Análisis</h1>
          <p>Administra grupos, detalles y asociaciones de las historias clínicas.</p>
        </div>
      </div>

      {groups.error && <div className="notice notice-error" role="alert">No se pudieron cargar los grupos: {groups.error} <button type="button" className="text-button" onClick={groups.reload}>Reintentar</button></div>}
      {details.error && <div className="notice notice-error" role="alert">No se pudieron cargar los detalles: {details.error} <button type="button" className="text-button" onClick={details.reload}>Reintentar</button></div>}
      {types.error && <div className="notice notice-error" role="alert">No se pudieron cargar los tipos de cita: {types.error} <button type="button" className="text-button" onClick={types.reload}>Reintentar</button></div>}
      {feedback && <div className="notice notice-success" role="status">{feedback}</div>}

      <section className="panel patient-history">
        <div className="patient-tabs" role="tablist" aria-label="Administración de análisis">
          {analysisTabs.map((tab, index) => (
            <button
              key={tab.id}
              id={`analysis-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls="analysis-tab-panel"
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => moveTab(event, index)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div id="analysis-tab-panel" className="patient-tab-content" role="tabpanel" aria-labelledby={`analysis-tab-${activeTab}`} tabIndex={0}>
          {activeTab === 'groups' ? (
            groups.loading || groups.data === null ? (
              <p className="muted">Cargando grupos…</p>
            ) : groups.data.length === 0 ? (
              <p className="muted">No hay grupos de análisis registrados.</p>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Grupo</th><th>Estado</th>{canManage && <th className="actions-column">Acciones</th>}</tr></thead>
                  <tbody>{groups.data.map((group) => (
                    <tr key={group.id_hcgeneral}>
                      <td>{group.det_hcgeneral}</td>
                      <td>{statusPill(group.activo)}</td>
                      {canManage && (
                        <td className="actions-cell">
                          <button
                            className={group.activo ? 'action-button action-button-edit' : 'action-button'}
                            type="button"
                            disabled={submitting}
                            onClick={() => toggleGroup(group)}
                          >
                            {group.activo ? 'Desactivar' : 'Activar'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )
          ) : activeTab === 'details' ? (
            <>
              {canManage && (
                <div className="page-heading-actions analysis-tab-actions">
                  <button
                    className="button button-primary"
                    type="button"
                    disabled={types.loading || !!types.error || groups.loading || !!groups.error || submitting}
                    onClick={() => setCreatingDetail(true)}
                  >
                    Nuevo detalle
                  </button>
                </div>
              )}
              {details.loading || details.data === null ? (
                <p className="muted">Cargando detalles…</p>
              ) : details.data.length === 0 ? (
                <p className="muted">No hay detalles de análisis registrados.</p>
              ) : (
                <div className="table-scroll">
                  <table>
                    <thead><tr><th>Grupo</th><th>Detalle</th><th>Estado</th>{canManage && <th className="actions-column">Acciones</th>}</tr></thead>
                    <tbody>{details.data.map((detail) => (
                      <tr key={detail.id_hc_detalle}>
                        <td>{detail.general ?? '—'}</td>
                        <td>{detail.detalle}</td>
                        <td>{statusPill(detail.activo)}</td>
                        {canManage && (
                          <td className="actions-cell">
                            <button
                              className={detail.activo ? 'action-button action-button-edit' : 'action-button'}
                              type="button"
                              disabled={submitting}
                              onClick={() => toggleDetail(detail)}
                            >
                              {detail.activo ? 'Desactivar' : 'Activar'}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="panel user-form-panel analysis-association-form">
          {editingId !== null && <p>Editando asociación. Selecciona el tipo de cita, el grupo y el detalle.</p>}
          <div className="field">
            <label htmlFor="analysis-type">Tipo de cita</label>
            <select id="analysis-type" value={typeId} onChange={(event) => changeType(event.target.value)} disabled={types.loading || !!types.error || submitting}>
              <option value="">{types.loading ? 'Cargando tipos…' : 'Selecciona un tipo de cita'}</option>
              {types.data?.map((type) => <option key={type.id_tipo_appointment} value={type.id_tipo_appointment}>{type.nom_tipo_appointment}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="analysis-group">Grupo de análisis</label>
            <select id="analysis-group" value={groupId} onChange={(event) => changeGroup(event.target.value)} disabled={!typeId || groups.loading || !!groups.error || submitting}>
              <option value="">{groups.loading ? 'Cargando grupos…' : 'Selecciona un grupo'}</option>
              {groups.data?.filter((group) => group.activo).map((group) => <option key={group.id_hcgeneral} value={group.id_hcgeneral}>{group.det_hcgeneral}</option>)}
            </select>
          </div>
          {typeId && groupId && canManage && (
            <form className="user-form" onSubmit={submit}>
              {editingId === null ? (
                <div className="field">
                  <label htmlFor="analysis-detail">Detalle de historia clínica</label>
                  <select id="analysis-detail" value={detailId} onChange={(event) => setDetailId(event.target.value)} required disabled={details.loading || !!details.error || submitting}>
                    <option value="">{details.loading ? 'Cargando detalles…' : 'Selecciona un detalle'}</option>
                    {details.data?.filter((detail) => detail.activo && String(detail.id_hc_general) === groupId).map((detail) => <option key={detail.id_hc_detalle} value={detail.id_hc_detalle}>{detail.detalle}</option>)}
                  </select>
                </div>
              ) : (
                <>
                  <div className="field">
                    <label htmlFor="analysis-detail-name">Nombre del detalle</label>
                    <input
                      id="analysis-detail-name"
                      value={detailName}
                      onChange={(event) => setDetailName(event.target.value)}
                      maxLength={255}
                      required
                      disabled={submitting}
                    />
                  </div>
                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      checked={detailActive}
                      onChange={(event) => setDetailActive(event.target.checked)}
                      disabled={submitting}
                    />
                    Detalle activo
                  </label>
                </>
              )}
              {error && <div className="notice notice-error" role="alert">{error}</div>}
              <div className="user-form-actions">
                <button className="button button-primary" type="submit" disabled={submitting || !detailId || (editingId === null ? (details.loading || !!details.error) : !detailName.trim())}>
                  {submitting ? 'Guardando…' : editingId === null ? 'Agregar detalle' : 'Guardar cambios'}
                </button>
                {editingId !== null && (
                  <button className="button button-secondary" type="button" disabled={submitting} onClick={() => { setEditingId(null); setDetailId(''); setDetailName(''); setDetailActive(true); setError(null) }}>
                    Cancelar edición
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
        {typeId && groupId && (
          <AssignmentsTable
            key={`${typeId}-${groupId}-${revision}`}
            typeId={typeId}
            groupId={groupId}
            canManage={canManage}
            submitting={submitting}
            onEdit={(id, selectedDetailId) => {
              setEditingId(id)
              setDetailId(String(selectedDetailId))
              const selectedDetail = details.data?.find((detail) => detail.id_hc_detalle === selectedDetailId)
              setDetailName(selectedDetail?.detalle ?? '')
              setDetailActive(selectedDetail?.activo ?? true)
              setError(null)
              setFeedback(null)
            }}
          />
        )}
            </>
          )}
        </div>
      </section>
      {creatingDetail && (
        <CreateDetailModal
          types={types.data ?? []}
          groups={groups.data ?? []}
          initialTypeId={typeId}
          initialGroupId={groupId}
          onClose={() => setCreatingDetail(false)}
          onCreated={(selectedTypeId, selectedGroupId) => {
            setTypeId(selectedTypeId)
            setGroupId(selectedGroupId)
            setDetailId('')
            setEditingId(null)
            setError(null)
            setCreatingDetail(false)
            setFeedback('Detalle creado y asociado correctamente.')
            details.reload()
            setRevision((value) => value + 1)
          }}
        />
      )}
    </section>
  )
}
