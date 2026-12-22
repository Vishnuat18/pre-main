export const RISK_ORDER = ['HEALTHY', 'WARNING', 'CRITICAL'];

export function clamp(value) {
  return Math.max(0, Math.min(1, value));
}

export function quickRisk(cpu, ram, disk, temperature) {
  const temp = temperature == null ? 45 : temperature;
  const load =
    0.3 * clamp((cpu - 40) / 55) +
    0.3 * clamp((ram - 40) / 55) +
    0.2 * clamp((disk - 55) / 45) +
    0.2 * clamp((temp - 50) / 35);
  const healthScore = Math.round(Math.max(0, 100 - load * 100));

  let risk = 'HEALTHY';
  if (cpu >= 90 || ram >= 92 || temp >= 85 || healthScore < 40) {
    risk = 'CRITICAL';
  } else if (cpu >= 75 || ram >= 78 || disk >= 88 || temp >= 72 || healthScore < 65) {
    risk = 'WARNING';
  }
  return { risk, healthScore };
}

export function recommendations(reading, risk) {
  const tips = [];
  if (reading.cpuUsage >= 75) tips.push('Find and stop the processes that use a lot of CPU.');
  if (reading.ramUsage >= 78) tips.push('Close programs you do not use, or add more RAM.');
  if (reading.diskUsage >= 85) tips.push('Free disk space: remove old files and unused programs.');
  if (reading.temperature != null && reading.temperature >= 72)
    tips.push('Clean the fan and the air vents. Use the device on a hard surface.');
  if (risk === 'CRITICAL')
    tips.push('Create a maintenance request now and check the device before the next work day.');
  if (!tips.length) tips.push('Keep the current usage. Run the monitor again later.');
  return tips;
}

export function riskClass(risk) {
  if (risk === 'CRITICAL') return 'danger';
  if (risk === 'WARNING') return 'warn';
  if (risk === 'HEALTHY') return 'ok';
  return 'muted';
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function titleCase(value) {
  if (!value) return '—';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function asPercent(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : 0;
}

export const emptyDevice = {
  deviceName: '',
  hostname: '',
  deviceType: 'LAPTOP',
  manufacturer: '',
  model: '',
  serialNumber: '',
  location: '',
  ownerName: '',
  osVersion: '',
  status: 'ACTIVE',
};

export const emptyReading = { cpuUsage: 45, ramUsage: 50, diskUsage: 60, temperature: 55 };

export const emptyRequest = {
  deviceId: '',
  issueTitle: '',
  issueDescription: '',
  priority: 'MEDIUM',
  reportedBy: '',
  assignedTo: '',
  status: 'OPEN',
};
