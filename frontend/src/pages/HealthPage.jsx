import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { ErrorBox, Meter, PageHeader, RiskBadge, Spinner, StatusBadge } from '../components/ui.jsx';
import { emptyReading, formatDate, quickRisk, titleCase } from '../utils.js';

export default function HealthPage({ notify }) {
  const [devices, setDevices] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [readings, setReadings] = useState(null);
  const [latest, setLatest] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyReading);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadDevices = useCallback(() => {
    setError('');
    api
      .devices()
      .then((list) => {
        setDevices(list);
        if (list.length && !selectedId) setSelectedId(String(list[0].id));
      })
      .catch((err) => setError(err.message));
  }, [selectedId]);

  useEffect(loadDevices, [loadDevices]);

  const loadReadings = useCallback(async () => {
    if (!selectedId) return;
    try {
      const [history, current] = await Promise.all([
        api.readings(selectedId),
        api.latestReading(selectedId).catch(() => null),
      ]);
      setReadings(history);
      setLatest(current);
    } catch (err) {
      setReadings([]);
      setLatest(null);
      setError(err.message);
    }
  }, [selectedId]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  const submitReading = async (event) => {
    event.preventDefault();
    if (!selectedId) {
      setFormError('Select a device first.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await api.addReading(selectedId, {
        cpuUsage: Number(form.cpuUsage),
        ramUsage: Number(form.ramUsage),
        diskUsage: Number(form.diskUsage),
        temperature: form.temperature === '' ? null : Number(form.temperature),
      });
      notify('Reading saved.');
      await loadReadings();
      await loadDevices();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (error && !devices) return <ErrorBox message={error} onRetry={loadDevices} />;
  if (!devices) return <Spinner label="Loading health data" />;

  const selected = devices.find((device) => String(device.id) === String(selectedId));
  const risk = latest ? quickRisk(latest.cpuUsage, latest.ramUsage, latest.diskUsage, latest.temperature) : null;

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Device health monitoring"
        title="Health readings"
        description="CPU, RAM, disk and temperature from the monitor script or a manual reading."
        actions={
          <button type="button" className="btn btn-secondary" onClick={loadReadings}>
            Refresh
          </button>
        }
      />

      {devices.length === 0 ? (
        <div className="panel">
          <p className="muted">No devices registered. Add a device first.</p>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <label className="select-label">
              <span>Device</span>
              <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
                {devices.map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.deviceName} ({titleCase(device.deviceType)})
                  </option>
                ))}
              </select>
            </label>
            {selected ? (
              <div className="chip-row">
                <StatusBadge status={selected.status} />
                <span className="chip">{selected.location || 'No location'}</span>
                <span className="chip">{selected.hostname || 'No hostname'}</span>
              </div>
            ) : null}
          </div>

          <div className="split">
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Latest reading</h2>
                  <p>{latest ? `Recorded ${formatDate(latest.recordedAt)}` : 'No reading for this device yet.'}</p>
                </div>
                {risk ? <RiskBadge risk={risk.risk} /> : null}
              </div>

              {latest ? (
                <>
                  <div className="reading-grid">
                    <div className="reading-tile">
                      <span>CPU</span>
                      <strong>{Math.round(latest.cpuUsage)}%</strong>
                      <Meter label="Processor" value={latest.cpuUsage} />
                    </div>
                    <div className="reading-tile">
                      <span>RAM</span>
                      <strong>{Math.round(latest.ramUsage)}%</strong>
                      <Meter label="Memory" value={latest.ramUsage} />
                    </div>
                    <div className="reading-tile">
                      <span>Disk</span>
                      <strong>{Math.round(latest.diskUsage)}%</strong>
                      <Meter label="Storage" value={latest.diskUsage} />
                    </div>
                    <div className="reading-tile">
                      <span>Temperature</span>
                      <strong>{latest.temperature == null ? 'N/A' : `${Math.round(latest.temperature)}°C`}</strong>
                      <Meter
                        label="Heat"
                        value={latest.temperature == null ? 0 : Math.min(100, (latest.temperature / 100) * 100)}
                      />
                    </div>
                  </div>
                  <div className="score-line">
                    <span>Health score</span>
                    <strong>{risk ? `${risk.healthScore}/100` : '—'}</strong>
                  </div>
                </>
              ) : (
                <p className="muted">Use the form on the right, or run device-monitor/monitor.py for this device.</p>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Add a reading</h2>
                  <p>Use this form to test without the monitor script.</p>
                </div>
              </div>
              <form className="mini-form" onSubmit={submitReading}>
                <label>
                  <span>CPU usage %</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={form.cpuUsage}
                    onChange={(event) => setForm({ ...form, cpuUsage: event.target.value })}
                    required
                  />
                </label>
                <label>
                  <span>RAM usage %</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={form.ramUsage}
                    onChange={(event) => setForm({ ...form, ramUsage: event.target.value })}
                    required
                  />
                </label>
                <label>
                  <span>Disk usage %</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={form.diskUsage}
                    onChange={(event) => setForm({ ...form, diskUsage: event.target.value })}
                    required
                  />
                </label>
                <label>
                  <span>Temperature °C (optional)</span>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    step="0.1"
                    value={form.temperature}
                    onChange={(event) => setForm({ ...form, temperature: event.target.value })}
                  />
                </label>
                {formError ? <p className="form-error">{formError}</p> : null}
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save reading'}
                </button>
              </form>
            </section>
          </div>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Reading history</h2>
                <p>Last 20 readings for this device.</p>
              </div>
            </div>
            {readings && readings.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>CPU</th>
                      <th>RAM</th>
                      <th>Disk</th>
                      <th>Temperature</th>
                      <th>Risk</th>
                    </tr>
                  </thead>
                  <tbody>
                    {readings.map((reading) => {
                      const score = quickRisk(reading.cpuUsage, reading.ramUsage, reading.diskUsage, reading.temperature);
                      return (
                        <tr key={reading.id}>
                          <td data-label="Time">{formatDate(reading.recordedAt)}</td>
                          <td data-label="CPU">{Math.round(reading.cpuUsage)}%</td>
                          <td data-label="RAM">{Math.round(reading.ramUsage)}%</td>
                          <td data-label="Disk">{Math.round(reading.diskUsage)}%</td>
                          <td data-label="Temperature">
                            {reading.temperature == null ? '—' : `${Math.round(reading.temperature)}°C`}
                          </td>
                          <td data-label="Risk">
                            <RiskBadge risk={score.risk} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">No readings were saved for this device.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
