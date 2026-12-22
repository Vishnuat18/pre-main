import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import {
  EmptyState,
  ErrorBox,
  Modal,
  PageHeader,
  RiskBadge,
  Spinner,
  StatusBadge,
  Meter,
} from '../components/ui.jsx';
import { emptyDevice, formatDate, titleCase } from '../utils.js';

function DeviceForm({ value, onChange }) {
  const set = (key) => (event) => onChange({ ...value, [key]: event.target.value });
  return (
    <div className="form-grid">
      <label>
        <span>Device name *</span>
        <input value={value.deviceName} onChange={set('deviceName')} placeholder="LAB-LAPTOP-05" maxLength={100} required />
      </label>
      <label>
        <span>Device type *</span>
        <select value={value.deviceType} onChange={set('deviceType')}>
          <option value="LAPTOP">Laptop</option>
          <option value="DESKTOP">Desktop</option>
        </select>
      </label>
      <label>
        <span>Hostname</span>
        <input value={value.hostname} onChange={set('hostname')} placeholder="lab-lt-05" maxLength={100} />
      </label>
      <label>
        <span>Manufacturer</span>
        <input value={value.manufacturer} onChange={set('manufacturer')} placeholder="Dell" maxLength={100} />
      </label>
      <label>
        <span>Model</span>
        <input value={value.model} onChange={set('model')} placeholder="Latitude 5440" maxLength={100} />
      </label>
      <label>
        <span>Serial number</span>
        <input value={value.serialNumber} onChange={set('serialNumber')} placeholder="DL-5440-1005" maxLength={100} />
      </label>
      <label>
        <span>Location</span>
        <input value={value.location} onChange={set('location')} placeholder="Computer Lab A" maxLength={100} />
      </label>
      <label>
        <span>Owner name</span>
        <input value={value.ownerName} onChange={set('ownerName')} placeholder="Nimal Perera" maxLength={100} />
      </label>
      <label>
        <span>Operating system</span>
        <input value={value.osVersion} onChange={set('osVersion')} placeholder="Windows 11 Pro" maxLength={100} />
      </label>
      <label>
        <span>Status</span>
        <select value={value.status} onChange={set('status')}>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="UNDER_MAINTENANCE">Under maintenance</option>
        </select>
      </label>
    </div>
  );
}

export default function DevicesPage({ notify }) {
  const [devices, setDevices] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('ALL');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyDevice);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [removing, setRemoving] = useState(null);

  const load = useCallback(() => {
    setError('');
    api
      .devices()
      .then(setDevices)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  const filtered = useMemo(() => {
    if (!devices) return [];
    const text = query.trim().toLowerCase();
    return devices.filter((device) => {
      const matchesType = type === 'ALL' || device.deviceType === type;
      const matchesText =
        !text ||
        [device.deviceName, device.hostname, device.ownerName, device.serialNumber, device.location]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(text));
      return matchesType && matchesText;
    });
  }, [devices, query, type]);

  const openCreate = () => {
    setEditing('new');
    setForm(emptyDevice);
    setFormError('');
  };

  const openEdit = (device) => {
    setEditing(device.id);
    setForm({
      deviceName: device.deviceName || '',
      hostname: device.hostname || '',
      deviceType: device.deviceType || 'LAPTOP',
      manufacturer: device.manufacturer || '',
      model: device.model || '',
      serialNumber: device.serialNumber || '',
      location: device.location || '',
      ownerName: device.ownerName || '',
      osVersion: device.osVersion || '',
      status: device.status || 'ACTIVE',
    });
    setFormError('');
  };

  const close = () => setEditing(null);

  const save = async (event) => {
    event.preventDefault();
    if (!form.deviceName.trim()) {
      setFormError('Enter the device name.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editing === 'new') {
        await api.createDevice(form);
        notify('Device registered.');
      } else {
        await api.updateDevice(editing, form);
        notify('Device details updated.');
      }
      close();
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await api.deleteDevice(removing.id);
      notify(`Deleted ${removing.deviceName}.`);
      setRemoving(null);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!devices) return <Spinner label="Loading devices" />;

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Device management"
        title="Registered devices"
        description="Register laptops and desktops. Edit or remove a device when it changes."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            + Register device
          </button>
        }
      />

      <div className="toolbar">
        <input
          className="search"
          type="search"
          value={query}
          placeholder="Search name, owner, serial number…"
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search devices"
        />
        <div className="segmented" role="group" aria-label="Filter by type">
          {['ALL', 'LAPTOP', 'DESKTOP'].map((option) => (
            <button
              key={option}
              type="button"
              className={type === option ? 'is-active' : ''}
              onClick={() => setType(option)}
            >
              {option === 'ALL' ? 'All' : titleCase(option)}
            </button>
          ))}
        </div>
        <span className="pill">{filtered.length} shown</span>
      </div>

      {devices.length === 0 ? (
        <EmptyState
          title="No devices yet"
          text="Register the first laptop or desktop to start health monitoring."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              Register device
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="No match" text="Change the search text or the type filter." />
      ) : (
        <div className="device-grid">
          {filtered.map((device) => (
            <article className="device-card" key={device.id}>
              <div className="device-card-head">
                <div>
                  <h3>{device.deviceName}</h3>
                  <p>
                    {titleCase(device.deviceType)} · {device.manufacturer || 'Unknown maker'} {device.model || ''}
                  </p>
                </div>
                <RiskBadge risk={device.risk} />
              </div>

              <div className="chip-row">
                <StatusBadge status={device.status} />
                <span className="chip">{device.location || 'No location'}</span>
                <span className="chip">Owner: {device.ownerName || '—'}</span>
              </div>

              {device.cpuUsage == null ? (
                <p className="muted small">No health reading yet. Add one on the Health monitoring page.</p>
              ) : (
                <div className="meter-group compact">
                  <Meter label="CPU" value={device.cpuUsage} />
                  <Meter label="RAM" value={device.ramUsage} />
                  <Meter label="Disk" value={device.diskUsage} />
                </div>
              )}

              <dl className="device-facts">
                <div>
                  <dt>Serial</dt>
                  <dd>{device.serialNumber || '—'}</dd>
                </div>
                <div>
                  <dt>Hostname</dt>
                  <dd>{device.hostname || '—'}</dd>
                </div>
                <div>
                  <dt>Registered</dt>
                  <dd>{formatDate(device.registeredAt)}</dd>
                </div>
                <div>
                  <dt>Last reading</dt>
                  <dd>{formatDate(device.lastReadingAt)}</dd>
                </div>
              </dl>

              <div className="card-actions">
                <button type="button" className="btn btn-secondary" onClick={() => openEdit(device)}>
                  Edit
                </button>
                <button type="button" className="btn btn-danger-ghost" onClick={() => setRemoving(device)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing !== null ? (
        <Modal
          title={editing === 'new' ? 'Register device' : 'Edit device'}
          subtitle="Fields marked * are required."
          onClose={close}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={close}>
                Cancel
              </button>
              <button type="submit" form="device-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editing === 'new' ? 'Register' : 'Save changes'}
              </button>
            </>
          }
        >
          <form id="device-form" onSubmit={save}>
            <DeviceForm value={form} onChange={setForm} />
            {formError ? <p className="form-error">{formError}</p> : null}
          </form>
        </Modal>
      ) : null}

      {removing ? (
        <Modal
          title="Delete device?"
          onClose={() => setRemoving(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setRemoving(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete}>
                Delete device
              </button>
            </>
          }
        >
          <p>
            This removes <strong>{removing.deviceName}</strong>, its health readings and its service requests.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
