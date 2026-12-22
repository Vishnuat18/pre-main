import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import {
  EmptyState,
  ErrorBox,
  Modal,
  PageHeader,
  PriorityBadge,
  Spinner,
} from '../components/ui.jsx';
import { emptyRequest, formatDate, titleCase } from '../utils.js';

const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export default function ServicePage({ notify }) {
  const [requests, setRequests] = useState(null);
  const [devices, setDevices] = useState([]);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyRequest);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [removing, setRemoving] = useState(null);

  const load = useCallback(() => {
    setError('');
    Promise.all([api.services(), api.devices()])
      .then(([requestList, deviceList]) => {
        setRequests(requestList);
        setDevices(deviceList);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  const filtered = useMemo(() => {
    if (!requests) return [];
    return filter === 'ALL' ? requests : requests.filter((request) => request.status === filter);
  }, [requests, filter]);

  const openCreate = () => {
    setForm({ ...emptyRequest, deviceId: devices.length ? String(devices[0].id) : '' });
    setFormError('');
    setCreating(true);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!form.deviceId) {
      setFormError('Select a device.');
      return;
    }
    if (!form.issueTitle.trim()) {
      setFormError('Enter the issue title.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await api.createService(form.deviceId, {
        issueTitle: form.issueTitle,
        issueDescription: form.issueDescription,
        priority: form.priority,
        reportedBy: form.reportedBy,
        assignedTo: form.assignedTo,
        status: form.status,
      });
      notify('Maintenance request created.');
      setCreating(false);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (request, status) => {
    try {
      const updated = await api.changeServiceStatus(request.id, status);
      setRequests((current) => current.map((item) => (item.id === request.id ? updated : item)));
      notify(`Request #${request.id} is now ${titleCase(status)}.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const confirmDelete = async () => {
    try {
      await api.deleteService(removing.id);
      setRequests((current) => current.filter((item) => item.id !== removing.id));
      setRemoving(null);
      notify('Service request deleted.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!requests) return <Spinner label="Loading service requests" />;

  const counts = {
    ALL: requests.length,
    OPEN: requests.filter((r) => r.status === 'OPEN').length,
    IN_PROGRESS: requests.filter((r) => r.status === 'IN_PROGRESS').length,
    RESOLVED: requests.filter((r) => r.status === 'RESOLVED').length,
    CLOSED: requests.filter((r) => r.status === 'CLOSED').length,
  };

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Service management"
        title="Maintenance requests"
        description="Report an issue, follow the work and update the status."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate} disabled={!devices.length}>
            + New request
          </button>
        }
      />

      <div className="segmented wide" role="group" aria-label="Filter requests">
        {['ALL', ...STATUSES].map((status) => (
          <button
            key={status}
            type="button"
            className={filter === status ? 'is-active' : ''}
            onClick={() => setFilter(status)}
          >
            {status === 'ALL' ? 'All' : titleCase(status)} ({counts[status]})
          </button>
        ))}
      </div>

      {devices.length === 0 ? (
        <EmptyState title="No device available" text="Register a device before you create a request." />
      ) : filtered.length === 0 ? (
        <EmptyState title="No requests here" text="Choose another status filter or create a new request." />
      ) : (
        <div className="request-cards">
          {filtered.map((request) => (
            <article className="request-card" key={request.id}>
              <div className="request-card-head">
                <div>
                  <span className="request-id">REQ-{String(request.id).padStart(3, '0')}</span>
                  <h3>{request.issueTitle}</h3>
                  <p className="muted">{request.deviceName}</p>
                </div>
                <div className="request-badges">
                  <PriorityBadge priority={request.priority} />
                  <span className={`badge badge-${request.status === 'OPEN' ? 'warn' : request.status === 'IN_PROGRESS' ? 'info' : 'ok'}`}>
                    {titleCase(request.status)}
                  </span>
                </div>
              </div>

              {request.issueDescription ? <p className="request-desc">{request.issueDescription}</p> : null}

              <dl className="device-facts">
                <div>
                  <dt>Reported by</dt>
                  <dd>{request.reportedBy || '—'}</dd>
                </div>
                <div>
                  <dt>Assigned to</dt>
                  <dd>{request.assignedTo || '—'}</dd>
                </div>
                <div>
                  <dt>Created</dt>
                  <dd>{formatDate(request.createdAt)}</dd>
                </div>
                <div>
                  <dt>Resolved</dt>
                  <dd>{formatDate(request.resolvedAt)}</dd>
                </div>
              </dl>

              {request.resolutionNote ? <p className="resolution">Note: {request.resolutionNote}</p> : null}

              <div className="card-actions">
                <label className="inline-select">
                  <span>Status</span>
                  <select value={request.status} onChange={(event) => changeStatus(request, event.target.value)}>
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {titleCase(status)}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="btn btn-danger-ghost" onClick={() => setRemoving(request)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {creating ? (
        <Modal
          title="New maintenance request"
          subtitle="Describe the problem and set the priority."
          onClose={() => setCreating(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setCreating(false)}>
                Cancel
              </button>
              <button type="submit" form="service-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Create request'}
              </button>
            </>
          }
        >
          <form id="service-form" className="form-grid" onSubmit={save}>
            <label className="span-2">
              <span>Device *</span>
              <select
                value={form.deviceId}
                onChange={(event) => setForm({ ...form, deviceId: event.target.value })}
                required
              >
                {devices.map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.deviceName} ({titleCase(device.deviceType)})
                  </option>
                ))}
              </select>
            </label>
            <label className="span-2">
              <span>Issue title *</span>
              <input
                value={form.issueTitle}
                onChange={(event) => setForm({ ...form, issueTitle: event.target.value })}
                placeholder="Fan noise and high temperature"
                maxLength={150}
                required
              />
            </label>
            <label className="span-2">
              <span>Description</span>
              <textarea
                rows="3"
                value={form.issueDescription}
                onChange={(event) => setForm({ ...form, issueDescription: event.target.value })}
                placeholder="What happened? When did it start?"
                maxLength={1000}
              />
            </label>
            <label>
              <span>Priority</span>
              <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((priority) => (
                  <option key={priority} value={priority}>
                    {titleCase(priority)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Reported by</span>
              <input
                value={form.reportedBy}
                onChange={(event) => setForm({ ...form, reportedBy: event.target.value })}
                placeholder="Your name"
                maxLength={100}
              />
            </label>
            <label>
              <span>Assigned to</span>
              <input
                value={form.assignedTo}
                onChange={(event) => setForm({ ...form, assignedTo: event.target.value })}
                placeholder="IT Support"
                maxLength={100}
              />
            </label>
            <label>
              <span>Status</span>
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {titleCase(status)}
                  </option>
                ))}
              </select>
            </label>
            {formError ? <p className="form-error span-2">{formError}</p> : null}
          </form>
        </Modal>
      ) : null}

      {removing ? (
        <Modal
          title="Delete request?"
          onClose={() => setRemoving(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setRemoving(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete}>
                Delete
              </button>
            </>
          }
        >
          <p>
            Delete request <strong>REQ-{String(removing.id).padStart(3, '0')}</strong> for {removing.deviceName}?
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
