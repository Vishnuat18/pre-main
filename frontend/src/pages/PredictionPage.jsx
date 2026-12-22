import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { EmptyState, ErrorBox, PageHeader, RiskBadge, Spinner } from '../components/ui.jsx';
import { asPercent, formatDate, riskClass } from '../utils.js';

const RISK_LABEL = {
  HEALTHY: 'Healthy',
  WARNING: 'Warning',
  CRITICAL: 'Critical',
};

export default function PredictionPage({ notify }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError('');
    setBusy(true);
    api
      .predictions()
      .then(setItems)
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false));
  }, []);

  useEffect(load, [load]);

  const analyze = async (deviceId) => {
    try {
      const result = await api.prediction(deviceId);
      setItems((current) => {
        const list = current || [];
        return list.some((item) => item.deviceId === deviceId)
          ? list.map((item) => (item.deviceId === deviceId ? result : item))
          : [...list, result];
      });
      notify(`${result.deviceName}: ${RISK_LABEL[result.risk]} (${result.healthScore}/100).`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!items) return <Spinner label="Loading predictions" />;

  return (
    <div className="stack">
      <PageHeader
        eyebrow="AI prediction"
        title="Device risk analysis"
        description="The Python model reads the latest values and gives Healthy, Warning or Critical."
        actions={
          <button type="button" className="btn btn-primary" onClick={load} disabled={busy}>
            {busy ? 'Analyzing…' : 'Analyze all'}
          </button>
        }
      />

      <div className="model-strip">
        <div>
          <span className="eyebrow">Model</span>
          <strong>Random Forest · scikit-learn</strong>
        </div>
        <div>
          <span className="eyebrow">Inputs</span>
          <strong>CPU, RAM, disk, temperature</strong>
        </div>
        <div>
          <span className="eyebrow">Output</span>
          <strong>Risk level + health score</strong>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No prediction yet"
          text="Add a health reading for a device. Then run the analysis."
        />
      ) : (
        <div className="prediction-grid">
          {items.map((item) => (
            <article className={`prediction-card border-${riskClass(item.risk)}`} key={item.deviceId}>
              <div className="prediction-head">
                <div>
                  <h3>{item.deviceName}</h3>
                  <p>{formatDate(item.predictedAt)}</p>
                </div>
                <RiskBadge risk={item.risk} />
              </div>

              <div className="score-row">
                <div className={`score-ring tone-${riskClass(item.risk)}`}>
                  <strong>{item.healthScore}</strong>
                  <span>/100</span>
                </div>
                <div>
                  <h4>{RISK_LABEL[item.risk]} device</h4>
                  <p className="muted">{item.message}</p>
                  <p className="source">
                    Source: <strong>{item.source}</strong> · Confidence {Math.round(item.confidence * 100)}%
                  </p>
                </div>
              </div>

              <div className="metric-chips">
                <span>CPU {asPercent(item.cpuUsage)}%</span>
                <span>RAM {asPercent(item.ramUsage)}%</span>
                <span>Disk {asPercent(item.diskUsage)}%</span>
                <span>{item.temperature == null ? 'Temp —' : `Temp ${Math.round(item.temperature)}°C`}</span>
              </div>

              <div className="tips">
                <h5>Recommended actions</h5>
                <ul>
                  {item.recommendations.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>

              <button type="button" className="btn btn-secondary full" onClick={() => analyze(item.deviceId)}>
                Analyze again
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
