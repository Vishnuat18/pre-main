import { quickRisk, recommendations } from './utils.js';

const state = {
  nextDeviceId: 5,
  nextReadingId: 12,
  nextServiceId: 4,
  devices: [
    {
      id: 1,
      deviceName: 'LAB-LAPTOP-01',
      hostname: 'lab-lt-01',
      deviceType: 'LAPTOP',
      manufacturer: 'Dell',
      model: 'Latitude 5440',
      serialNumber: 'DL-5440-1001',
      location: 'Computer Lab A',
      ownerName: 'Nimal Perera',
      osVersion: 'Windows 11 Pro',
      status: 'ACTIVE',
      registeredAt: '2026-12-02T09:15:00',
      updatedAt: '2026-12-02T09:15:00',
    },
    {
      id: 2,
      deviceName: 'OFFICE-PC-02',
      hostname: 'office-pc-02',
      deviceType: 'DESKTOP',
      manufacturer: 'HP',
      model: 'ProDesk 400 G7',
      serialNumber: 'HP-400G7-2202',
      location: 'Finance Office',
      ownerName: 'Aisha Khan',
      osVersion: 'Windows 10 Pro',
      status: 'ACTIVE',
      registeredAt: '2026-11-21T11:40:00',
      updatedAt: '2026-12-18T08:10:00',
    },
    {
      id: 3,
      deviceName: 'FIN-LAPTOP-03',
      hostname: 'fin-lt-03',
      deviceType: 'LAPTOP',
      manufacturer: 'Lenovo',
      model: 'ThinkPad T14',
      serialNumber: 'LN-T14-3303',
      location: 'Finance Office',
      ownerName: 'Ravi Silva',
      osVersion: 'Ubuntu 24.04',
      status: 'ACTIVE',
      registeredAt: '2026-11-10T14:05:00',
      updatedAt: '2026-12-19T16:20:00',
    },
    {
      id: 4,
      deviceName: 'SALES-PC-04',
      hostname: 'sales-pc-04',
      deviceType: 'DESKTOP',
      manufacturer: 'Asus',
      model: 'ExpertCenter D500',
      serialNumber: 'AS-D500-4404',
      location: 'Sales Floor',
      ownerName: 'Maya Fernando',
      osVersion: 'Windows 11 Home',
      status: 'INACTIVE',
      registeredAt: '2026-10-30T10:00:00',
      updatedAt: '2026-12-01T09:00:00',
    },
  ],
  readings: [
    { id: 1, deviceId: 1, cpuUsage: 32, ramUsage: 48, diskUsage: 62, temperature: 51, recordedAt: '2026-12-22T08:30:00' },
    { id: 2, deviceId: 2, cpuUsage: 81, ramUsage: 84, diskUsage: 91, temperature: 74, recordedAt: '2026-12-22T08:32:00' },
    { id: 3, deviceId: 3, cpuUsage: 62, ramUsage: 58, diskUsage: 71, temperature: 63, recordedAt: '2026-12-22T08:35:00' },
    { id: 4, deviceId: 1, cpuUsage: 28, ramUsage: 44, diskUsage: 61, temperature: 49, recordedAt: '2026-12-22T07:30:00' },
    { id: 5, deviceId: 2, cpuUsage: 76, ramUsage: 80, diskUsage: 90, temperature: 71, recordedAt: '2026-12-22T07:32:00' },
    { id: 6, deviceId: 3, cpuUsage: 55, ramUsage: 52, diskUsage: 70, temperature: 60, recordedAt: '2026-12-22T07:35:00' },
  ],
  services: [
    {
      id: 1,
      deviceId: 2,
      issueTitle: 'Fan noise and high temperature',
      issueDescription: 'The desktop is hot and the fan runs at full speed all day.',
      priority: 'HIGH',
      status: 'OPEN',
      reportedBy: 'Aisha Khan',
      assignedTo: 'IT Support',
      resolutionNote: null,
      createdAt: '2026-12-21T10:12:00',
      updatedAt: '2026-12-21T10:12:00',
      resolvedAt: null,
    },
    {
      id: 2,
      deviceId: 3,
      issueTitle: 'Low disk space warning',
      issueDescription: 'The laptop shows a low disk space message.',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      reportedBy: 'Ravi Silva',
      assignedTo: 'Nadeesha',
      resolutionNote: null,
      createdAt: '2026-12-19T15:45:00',
      updatedAt: '2026-12-20T09:05:00',
      resolvedAt: null,
    },
    {
      id: 3,
      deviceId: 1,
      issueTitle: 'Battery drains fast',
      issueDescription: 'Battery life dropped to about one hour.',
      priority: 'LOW',
      status: 'RESOLVED',
      reportedBy: 'Nimal Perera',
      assignedBy: null,
      assignedTo: 'IT Support',
      resolutionNote: 'Battery replaced under warranty.',
      createdAt: '2026-12-05T09:20:00',
      updatedAt: '2026-12-08T13:00:00',
      resolvedAt: '2026-12-08T13:00:00',
    },
  ],
};

function deviceById(id) {
  return state.devices.find((device) => device.id === Number(id));
}

function latestReading(deviceId) {
  return state.readings
    .filter((reading) => reading.deviceId === Number(deviceId))
    .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt) || b.id - a.id)[0];
}

function deviceView(device) {
  const reading = latestReading(device.id);
  if (!reading) {
    return { ...device, cpuUsage: null, ramUsage: null, diskUsage: null, temperature: null, lastReadingAt: null, risk: null, healthScore: null };
  }
  const { risk, healthScore } = quickRisk(reading.cpuUsage, reading.ramUsage, reading.diskUsage, reading.temperature);
  return {
    ...device,
    cpuUsage: reading.cpuUsage,
    ramUsage: reading.ramUsage,
    diskUsage: reading.diskUsage,
    temperature: reading.temperature,
    lastReadingAt: reading.recordedAt,
    risk,
    healthScore,
  };
}

function serviceView(service) {
  const device = deviceById(service.deviceId);
  return { ...service, deviceName: device ? device.deviceName : 'Unknown device' };
}

function prediction(device) {
  const reading = latestReading(device.id);
  if (!reading) {
    const error = new Error('No health reading exists for this device. Add a reading first.');
    error.validation = null;
    throw error;
  }
  const { risk, healthScore } = quickRisk(reading.cpuUsage, reading.ramUsage, reading.diskUsage, reading.temperature);
  return {
    deviceId: device.id,
    deviceName: device.deviceName,
    risk,
    healthScore,
    confidence: 0.92,
    message:
      risk === 'HEALTHY'
        ? 'The device is in a good state. Keep the current usage.'
        : risk === 'WARNING'
          ? 'Usage is high. Check the running programs and clean the device.'
          : 'The device needs service now. Create a maintenance request.',
    recommendations: recommendations(reading, risk),
    cpuUsage: reading.cpuUsage,
    ramUsage: reading.ramUsage,
    diskUsage: reading.diskUsage,
    temperature: reading.temperature,
    source: 'DEMO MODEL',
    predictedAt: new Date().toISOString(),
  };
}

function stats() {
  const devices = state.devices.map(deviceView);
  const withRisk = devices.filter((device) => device.risk);
  const average = (key) => {
    const values = devices.map((d) => d[key]).filter((value) => value != null);
    return values.length ? Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10 : 0;
  };
  return {
    totalDevices: devices.length,
    activeDevices: devices.filter((d) => d.status === 'ACTIVE').length,
    inactiveDevices: devices.filter((d) => d.status === 'INACTIVE').length,
    underMaintenance: devices.filter((d) => d.status === 'UNDER_MAINTENANCE').length,
    openRequests: state.services.filter((s) => s.status === 'OPEN').length,
    inProgressRequests: state.services.filter((s) => s.status === 'IN_PROGRESS').length,
    resolvedRequests: state.services.filter((s) => ['RESOLVED', 'CLOSED'].includes(s.status)).length,
    healthyDevices: withRisk.filter((d) => d.risk === 'HEALTHY').length,
    warningDevices: withRisk.filter((d) => d.risk === 'WARNING').length,
    criticalDevices: withRisk.filter((d) => d.risk === 'CRITICAL').length,
    averageCpu: average('cpuUsage'),
    averageRam: average('ramUsage'),
    averageDisk: average('diskUsage'),
    devices: devices.map((d) => ({
      id: d.id,
      deviceName: d.deviceName,
      deviceType: d.deviceType,
      status: d.status,
      cpuUsage: d.cpuUsage || 0,
      ramUsage: d.ramUsage || 0,
      diskUsage: d.diskUsage || 0,
      temperature: d.temperature,
      risk: d.risk || 'NO DATA',
      healthScore: d.healthScore || 0,
    })),
    recentRequests: state.services.slice(0, 5).map(serviceView),
  };
}

function parseBody(options) {
  if (!options || !options.body) return {};
  return typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
}

function devicePayload(body, existing) {
  if (!body.deviceName || !body.deviceName.trim()) {
    throw new Error('Device name is required');
  }
  const duplicate = state.devices.some(
    (d) => d.id !== (existing ? existing.id : -1) && body.serialNumber && d.serialNumber === body.serialNumber
  );
  if (duplicate) throw new Error('Serial number is already registered');
  return {
    ...body,
    deviceName: body.deviceName.trim(),
    deviceType: body.deviceType || 'LAPTOP',
    status: body.status || 'ACTIVE',
  };
}

export async function demoRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = parseBody(options);
  await new Promise((resolve) => setTimeout(resolve, 120));
  let match;

  if (path === '/dashboard/stats' && method === 'GET') return stats();
  if (path === '/status') return { service: 'Demo API', status: 'UP' };

  if (path === '/devices' && method === 'GET') {
    return state.devices.map(deviceView);
  }
  if (path === '/devices' && method === 'POST') {
    const device = {
      ...devicePayload(body, null),
      id: state.nextDeviceId++,
      registeredAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.devices.unshift(device);
    return deviceView(device);
  }
  if ((match = path.match(/^\/devices\/(\d+)$/))) {
    const device = deviceById(match[1]);
    if (!device) throw new Error('Device was not found');
    if (method === 'GET') return deviceView(device);
    if (method === 'PUT') {
      Object.assign(device, devicePayload(body, device), { updatedAt: new Date().toISOString() });
      return deviceView(device);
    }
    if (method === 'DELETE') {
      state.devices = state.devices.filter((d) => d.id !== device.id);
      state.readings = state.readings.filter((r) => r.deviceId !== device.id);
      state.services = state.services.filter((s) => s.deviceId !== device.id);
      return null;
    }
  }

  if ((match = path.match(/^\/devices\/(\d+)\/readings$/))) {
    const device = deviceById(match[1]);
    if (!device) throw new Error('Device was not found');
    if (method === 'POST') {
      const reading = {
        id: state.nextReadingId++,
        deviceId: device.id,
        cpuUsage: Number(body.cpuUsage),
        ramUsage: Number(body.ramUsage),
        diskUsage: Number(body.diskUsage),
        temperature: body.temperature === null || body.temperature === '' ? null : Number(body.temperature),
        recordedAt: new Date().toISOString(),
      };
      state.readings.unshift(reading);
      return reading;
    }
    if (method === 'GET') {
      return state.readings
        .filter((r) => r.deviceId === device.id)
        .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt) || b.id - a.id)
        .slice(0, 20);
    }
  }
  if ((match = path.match(/^\/devices\/(\d+)\/readings\/latest$/))) {
    const reading = latestReading(match[1]);
    if (!reading) throw new Error('No reading exists for this device');
    return reading;
  }
  if (path === '/readings/latest' && method === 'GET') {
    return [...state.readings].sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt)).slice(0, 50);
  }

  if (path === '/predictions' && method === 'GET') {
    return state.devices.filter((device) => latestReading(device.id)).map(prediction);
  }
  if ((match = path.match(/^\/predictions\/(\d+)$/))) {
    const device = deviceById(match[1]);
    if (!device) throw new Error('Device was not found');
    return prediction(device);
  }

  if (path === '/services' && method === 'GET') {
    return [...state.services]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(serviceView);
  }
  if ((match = path.match(/^\/devices\/(\d+)\/services$/))) {
    const device = deviceById(match[1]);
    if (!device) throw new Error('Device was not found');
    if (method === 'GET') {
      return state.services.filter((s) => s.deviceId === device.id).map(serviceView);
    }
    if (method === 'POST') {
      if (!body.issueTitle || !body.issueTitle.trim()) throw new Error('Issue title is required');
      const now = new Date().toISOString();
      const service = {
        id: state.nextServiceId++,
        deviceId: device.id,
        issueTitle: body.issueTitle.trim(),
        issueDescription: body.issueDescription || '',
        priority: body.priority || 'MEDIUM',
        status: body.status || 'OPEN',
        reportedBy: body.reportedBy || '',
        assignedTo: body.assignedTo || '',
        resolutionNote: body.resolutionNote || null,
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
      };
      state.services.unshift(service);
      return serviceView(service);
    }
  }
  if ((match = path.match(/^\/services\/(\d+)$/))) {
    const service = state.services.find((s) => s.id === Number(match[1]));
    if (!service) throw new Error('Service request was not found');
    if (method === 'DELETE') {
      state.services = state.services.filter((s) => s.id !== service.id);
      return null;
    }
    if (method === 'PUT') {
      Object.assign(service, {
        issueTitle: body.issueTitle ?? service.issueTitle,
        issueDescription: body.issueDescription ?? service.issueDescription,
        priority: body.priority ?? service.priority,
        status: body.status ?? service.status,
        assignedTo: body.assignedTo ?? service.assignedTo,
        resolutionNote: body.resolutionNote ?? service.resolutionNote,
        updatedAt: new Date().toISOString(),
      });
      return serviceView(service);
    }
  }
  if ((match = path.match(/^\/services\/(\d+)\/status$/)) && method === 'PATCH') {
    const service = state.services.find((s) => s.id === Number(match[1]));
    if (!service) throw new Error('Service request was not found');
    service.status = body.status;
    service.updatedAt = new Date().toISOString();
    service.resolvedAt = ['RESOLVED', 'CLOSED'].includes(body.status)
      ? service.resolvedAt || new Date().toISOString()
      : null;
    return serviceView(service);
  }

  throw new Error(`Demo API does not handle ${method} ${path}`);
}
