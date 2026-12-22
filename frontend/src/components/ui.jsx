import React from 'react';
import { riskClass, titleCase } from '../utils.js';

export function Badge({ children, tone = 'muted' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function RiskBadge({ risk }) {
  return <Badge tone={riskClass(risk)}>{risk || 'NO DATA'}</Badge>;
}

export function StatusBadge({ status }) {
  const tone =
    status === 'ACTIVE' ? 'ok' : status === 'UNDER_MAINTENANCE' ? 'warn' : status === 'INACTIVE' ? 'muted' : 'info';
  return <Badge tone={tone}>{titleCase(status)}</Badge>;
}

export function PriorityBadge({ priority }) {
  const tone = priority === 'URGENT' ? 'danger' : priority === 'HIGH' ? 'warn' : priority === 'LOW' ? 'muted' : 'info';
  return <Badge tone={tone}>{titleCase(priority)}</Badge>;
}

export function StatCard({ label, value, hint, tone = 'default' }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {hint ? <span className="stat-hint">{hint}</span> : null}
    </div>
  );
}

export function Meter({ label, value, suffix = '%' }) {
  const number = Math.max(0, Math.min(100, Number(value) || 0));
  const tone = number >= 90 ? 'danger' : number >= 75 ? 'warn' : 'ok';
  return (
    <div className="meter">
      <div className="meter-head">
        <span>{label}</span>
        <strong>
          {Math.round(number)}
          {suffix}
        </strong>
      </div>
      <div className="meter-track">
        <span className={`meter-fill fill-${tone}`} style={{ width: `${number}%` }} />
      </div>
    </div>
  );
}

export function Modal({ title, subtitle, children, onClose, footer }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-mark">—</div>
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {action}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

export function Spinner({ label = 'Loading data' }) {
  return (
    <div className="loading">
      <span className="spinner" />
      {label}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="error-box">
      <strong>Something went wrong.</strong>
      <p>{message}</p>
      {onRetry ? (
        <button className="btn btn-secondary" type="button" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}
