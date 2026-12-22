import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { Meter, PageHeader, PriorityBadge, RiskBadge, Spinner, StatCard, StatusBadge, ErrorBox } from '../components/ui.jsx';
import { asPercent, formatDate, titleCase } from '../utils.js';

export default function DashboardPage({ onNavigate }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api
      .stats()
      .then(setStats)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!stats) return <Spinner label="Loading the dashboard" />;

  const scored = stats.healthyDevices + stats.warningDevices + stats.criticalDevices;
  const healthyShare = scored ? Math.round((stats.healthyDevices / scored) * 100) : 0;
  const warningShare = scored ? Math.round((stats.warningDevices / scored) * 100) : 0;
  const criticalShare = scored ? Math.round((stats.criticalDevices / scored) * 100) : 0;

  return (
    <div className="stack">
      <PageHeader
        eyebrow="Overview"
        title="Fleet dashboard"
        description="Device count, health state and open maintenance work in one place."
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={load}>
              Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('devices')}>
              Register device
            </button>
          </>
        }
      />

      <section className="stat-grid" aria-label="Key numbers">
        <StatCard label="Total devices" value={stats.totalDevices} hint={`${stats.activeDevices} active`} />
        <StatCard
          label="Open service requests"
          value={stats.openRequests}
          hint={`${stats.inProgressRequests} in progress`}
          tone="warn"
        />
        <StatCard
          label="Critical devices"
          value={stats.criticalDevices}
          hint={stats.criticalDevices ? 'Service needed now' : 'None right now'}
          tone="danger"
        />
        <StatCard label="Under maintenance" value={stats.underMaintenance} hint={`${stats.resolvedRequests} resolved`} tone="info" />
      </section>

      <div className="split">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Health distribution</h2>
              <p>Risk levels from the latest device readings.</p>
            </div>
            <span className="pill">{scored} monitored</span>
          </div>

          <div className="health-summary">
            <div
              className="ring"
              style={{
                background: `conic-gradient(#22c55e 0 ${healthyShare}%, #f59e0b ${healthyShare}% ${healthyShare + warningShare}%, #ef4444 ${
                  healthyShare + warningShare
                }% ${healthyShare + warningShare + criticalShare}%, #e2e8f0 0)`,
              }}
            >
              <div className="ring-hole">
                <strong>{healthyShare}%</strong>
                <span>healthy</span>
              </div>
            </div>
            <ul className="legend">
              <li>
                <span className="legend-dot dot-ok" /> Healthy <strong>{stats.healthyDevices}</strong>
              </li>
              <li>
                <span className="legend-dot dot-warn" /> Warning <strong>{stats.warningDevices}</strong>
              </li>
              <li>
                <span className="legend-dot dot-danger" /> Critical <strong>{stats.criticalDevices}</strong>
              </li>
            </ul>
          </div>

          <div className="meter-group">
            <Meter label="Average CPU usage" value={stats.averageCpu} />
            <Meter label="Average RAM usage" value={stats.averageRam} />
            <Meter label="Average disk usage" value={stats.averageDisk} />
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Recent service requests</h2>
              <p>The newest reported issues.</p>
            </div>
            <button type="button" className="link-btn" onClick={() => onNavigate('service')}>
              View all
            </button>
          </div>

          {stats.recentRequests.length === 0 ? (
            <p className="muted">No service requests yet.</p>
          ) : (
            <ul className="request-list">
              {stats.recentRequests.map((request) => (
                <li key={request.id}>
                  <div className="request-top">
                    <strong>{request.issueTitle}</strong>
                    <PriorityBadge priority={request.priority} />
                  </div>
                  <div className="request-meta">
                    <span>{request.deviceName}</span>
                    <span>{formatDate(request.createdAt)}</span>
                    <StatusBadge status={request.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Device health</h2>
            <p>Latest reading for each registered device.</p>
          </div>
          <button type="button" className="link-btn" onClick={() => onNavigate('health')}>
            Open monitoring
          </button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Device</th>
                <th>Type</th>
                <th>Status</th>
                <th>CPU</th>
                <th>RAM</th>
                <th>Disk</th>
                <th>Temp</th>
                <th>Risk</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {stats.devices.map((device) => (
                <tr key={device.id}>
                  <td data-label="Device">
                    <strong>{device.deviceName}</strong>
                  </td>
                  <td data-label="Type">{titleCase(device.deviceType)}</td>
                  <td data-label="Status">
                    <StatusBadge status={device.status} />
                  </td>
                  <td data-label="CPU">{asPercent(device.cpuUsage)}%</td>
                  <td data-label="RAM">{asPercent(device.ramUsage)}%</td>
                  <td data-label="Disk">{asPercent(device.diskUsage)}%</td>
                  <td data-label="Temp">{device.temperature == null ? '—' : `${Math.round(device.temperature)}°C`}</td>
                  <td data-label="Risk">
                    <RiskBadge risk={device.risk} />
                  </td>
                  <td data-label="Score">{device.healthScore ? `${device.healthScore}/100` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
