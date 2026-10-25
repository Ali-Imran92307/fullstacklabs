// In-memory student management API.
// Resources: students, teachers, attendance, and marks.
// Example: POST /students with {"name":"Ali","email":"ali@example.com"}.
const http = require('node:http');
const { URL } = require('node:url');

const resources = {
  students: { items: [], nextId: 1 },
  teachers: { items: [], nextId: 1 },
  attendance: { items: [], nextId: 1 },
  marks: { items: [], nextId: 1 },
};

const send = (res, status, body) => {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(body));
};

const readBody = async (req) => {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 65536) {
      const error = new Error('Too large');
      error.status = 413;
      throw error;
    }
  }
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const error = new Error('Invalid JSON');
    error.status = 400;
    throw error;
  }
};

const requiredString = (value, field) => {
  if (typeof value !== 'string' || !value.trim()) {
    return `${field} is required`;
  }
  return null;
};

const validate = (resource, data) => {
  const fields = {
    students: ['name'],
    teachers: ['name', 'subject'],
    attendance: ['studentId', 'date', 'status'],
    marks: ['studentId', 'subject', 'score'],
  }[resource];

  for (const field of fields) {
    const error = field === 'studentId' || field === 'score'
      ? (data[field] === undefined ? `${field} is required` : null)
      : requiredString(data[field], field);
    if (error) return error;
  }

  if (resource === 'attendance') {
    if (!['present', 'absent'].includes(data.status)) {
      return 'status must be present or absent';
    }
  }

  if (resource === 'marks') {
    if (!Number.isFinite(data.score) || data.score < 0) {
      return 'score must be a non-negative number';
    }
    if (data.maxScore !== undefined &&
        (!Number.isFinite(data.maxScore) || data.maxScore <= 0)) {
      return 'maxScore must be a positive number';
    }
    if (data.maxScore !== undefined && data.score > data.maxScore) {
      return 'score cannot be greater than maxScore';
    }
  }

  if (['attendance', 'marks'].includes(resource)) {
    if (!Number.isInteger(data.studentId) || data.studentId < 1) {
      return 'studentId must be a positive integer';
    }
    if (!resources.students.items.some((student) => student.id === data.studentId)) {
      return 'studentId does not reference an existing student';
    }
  }

  return null;
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  try {
    const url = new URL(req.url, 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean);
    const resource = parts[0];
    const collection = resources[resource];

    if (!collection || parts.length > 2 || (parts[1] && !/^\d+$/.test(parts[1]))) {
      return send(res, 404, { error: 'Not found' });
    }

    const id = parts[1] ? Number(parts[1]) : null;
    const existing = id === null
      ? null
      : collection.items.find((item) => item.id === id);

    if (req.method === 'GET') {
      if (id !== null && !existing) return send(res, 404, { error: 'Record not found' });
      if (id !== null) return send(res, 200, existing);
      return send(res, 200, collection.items);
    }

    if (!['POST', 'PUT', 'DELETE'].includes(req.method)) {
      return send(res, 405, { error: 'Method not allowed' });
    }
    if (req.method !== 'POST' && id === null) {
      return send(res, 400, { error: 'An id is required' });
    }
    if (req.method !== 'POST' && !existing) {
      return send(res, 404, { error: 'Record not found' });
    }

    if (req.method === 'DELETE') {
      collection.items = collection.items.filter((item) => item.id !== id);
      return send(res, 200, { message: 'Record deleted' });
    }

    const data = await readBody(req);
    const record = req.method === 'PUT' ? { ...existing, ...data } : data;
    const validationError = validate(resource, record);
    if (validationError) return send(res, 400, { error: validationError });

    if (req.method === 'POST') {
      const created = { id: collection.nextId++, ...data };
      collection.items.push(created);
      return send(res, 201, created);
    }

    Object.assign(existing, data);
    return send(res, 200, existing);
  } catch (error) {
    if (error.status) return send(res, error.status, { error: error.message });
    console.error(error);
    return send(res, 500, { error: 'Server error' });
  }
});
server.listen(3004, () => console.log('Memory API: http://localhost:3004/students'));
