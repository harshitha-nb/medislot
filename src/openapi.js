const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

// Small helpers so the definition stays short and consistent
const json = (schema) => ({ 'application/json': { schema } });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const reply = (description, schemaName) =>
  schemaName ? { description, content: json(ref(schemaName)) } : { description };
const error = (description) => reply(description, 'Error');
const body = (schema) => ({ required: true, content: json(schema) });
const secured = [{ bearerAuth: [] }];
const idParam = (name, example) => ({
  name, in: 'path', required: true, schema: { type: 'integer' }, example,
});
const dateQuery = (required, description) => ({
  name: 'date', in: 'query', required, description,
  schema: { type: 'string', format: 'date' }, example: tomorrow,
});

const unauthorized = error('Missing, invalid or expired token');
const forbidden = error('Your role is not allowed to use this endpoint');
const serverError = error('Unexpected server error');

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'MediSlot API',
    version: '2.0.0',
    description:
      'Healthcare appointment booking backend. Patients search doctors and book slots, doctors ' +
      'publish availability, and admins manage the platform. The database guarantees a slot can ' +
      'never be double-booked.\n\n' +
      '**How to try protected endpoints:** call `POST /api/auth/login`, copy the `token` from the ' +
      'response, click **Authorize** at the top, paste it, and press Authorize. Tokens last 1 hour.\n\n' +
      'Cached endpoints return an `X-Cache` header (`HIT` or `MISS`). In production, requests are ' +
      'rate limited and a `429` response means too many requests.',
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'System' },
    { name: 'Auth', description: 'Register, log in, current user' },
    { name: 'Catalog', description: 'Public search of doctors and slots' },
    { name: 'Appointments', description: 'Patients book and cancel' },
    { name: 'Doctor portal', description: 'Doctors manage their own slots and bookings' },
    { name: 'Admin', description: 'Platform statistics and data management' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: { error: { type: 'string', example: 'Something went wrong' } },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '12' },
          name: { type: 'string', example: 'Test User' },
          email: { type: 'string', example: 'test@example.com' },
          role: { type: 'string', enum: ['patient', 'doctor', 'admin'] },
        },
      },
      Doctor: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '7' },
          name: { type: 'string', example: 'Dr. Priya Menon' },
          specialty: { type: 'string', example: 'Cardiology' },
          clinic: { type: 'string', example: 'Sunrise Care Clinic' },
          city: { type: 'string', example: 'Chennai' },
          experience_years: { type: 'integer', example: 12 },
          consultation_fee: { type: 'string', example: '1000.00' },
        },
      },
      DoctorDetail: {
        allOf: [
          ref('Doctor'),
          { type: 'object', properties: { address: { type: 'string', example: '42, MG Road, Adyar' } } },
        ],
      },
      DoctorList: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          count: { type: 'integer', example: 10 },
          hasMore: { type: 'boolean', description: 'True when another page exists' },
          doctors: { type: 'array', items: ref('Doctor') },
        },
      },
      Slot: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '101' },
          start_time: { type: 'string', format: 'date-time' },
          end_time: { type: 'string', format: 'date-time' },
        },
      },
      SlotList: {
        type: 'object',
        properties: {
          doctorId: { type: 'integer', example: 1 },
          date: { type: 'string', example: tomorrow },
          slots: { type: 'array', items: ref('Slot') },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '55' },
          slot_id: { type: 'string', example: '101' },
          patient_id: { type: 'string', example: '12' },
          status: { type: 'string', enum: ['confirmed', 'cancelled'] },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      MyAppointment: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['confirmed', 'cancelled'] },
          created_at: { type: 'string', format: 'date-time' },
          start_time: { type: 'string', format: 'date-time' },
          end_time: { type: 'string', format: 'date-time' },
          doctor: { type: 'string', example: 'Dr. Priya Menon' },
          specialty: { type: 'string', example: 'Cardiology' },
          clinic: { type: 'string' },
          city: { type: 'string' },
        },
      },
      PortalSlot: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          start_time: { type: 'string', format: 'date-time' },
          end_time: { type: 'string', format: 'date-time' },
          booked: { type: 'boolean' },
        },
      },
      PortalAppointment: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['confirmed', 'cancelled'] },
          created_at: { type: 'string', format: 'date-time' },
          start_time: { type: 'string', format: 'date-time' },
          end_time: { type: 'string', format: 'date-time' },
          patient: { type: 'string', example: 'Demo Patient' },
        },
      },
      AdminStats: {
        type: 'object',
        properties: {
          doctors: { type: 'integer' },
          patients: { type: 'integer' },
          clinics: { type: 'integer' },
          confirmed_appointments: { type: 'integer' },
          cancelled_appointments: { type: 'integer' },
        },
      },
      Lookups: {
        type: 'object',
        properties: {
          specialties: {
            type: 'array',
            items: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } },
          },
          clinics: {
            type: 'array',
            items: {
              type: 'object',
              properties: { id: { type: 'string' }, name: { type: 'string' }, city: { type: 'string' } },
            },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health check',
        responses: {
          200: {
            description: 'The service is running',
            content: json({ type: 'object', properties: { status: { type: 'string', example: 'ok' } } }),
          },
        },
      },
    },

    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new patient',
        requestBody: body({
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string', example: 'Demo Patient' },
            email: { type: 'string', example: 'demo.patient@example.com' },
            password: { type: 'string', minLength: 8, example: 'password123' },
          },
        }),
        responses: {
          201: reply('Account created', 'User'),
          400: error('Missing fields, or password shorter than 8 characters'),
          409: error('Email already registered'),
          500: serverError,
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive a JWT (valid for 1 hour)',
        requestBody: body({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', example: 'demo.patient@example.com' },
            password: { type: 'string', example: 'password123' },
          },
        }),
        responses: {
          200: {
            description: 'Login succeeded',
            content: json({ type: 'object', properties: { token: { type: 'string' } } }),
          },
          400: error('Missing fields'),
          401: error('Invalid email or password'),
          500: serverError,
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'The currently logged-in user',
        security: secured,
        responses: { 200: reply('The current user', 'User'), 401: unauthorized, 404: error('User no longer exists') },
      },
    },

    '/api/meta': {
      get: {
        tags: ['Catalog'],
        summary: 'Specialties and cities (for search dropdowns)',
        responses: {
          200: {
            description: 'Lists of names',
            content: json({
              type: 'object',
              properties: {
                specialties: { type: 'array', items: { type: 'string' } },
                cities: { type: 'array', items: { type: 'string' } },
              },
            }),
          },
        },
      },
    },
    '/api/doctors': {
      get: {
        tags: ['Catalog'],
        summary: 'Search doctors (paginated, cached 60 seconds)',
        parameters: [
          { name: 'specialty', in: 'query', schema: { type: 'string' }, example: 'Cardiology' },
          { name: 'city', in: 'query', schema: { type: 'string' }, example: 'Chennai' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1, minimum: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, minimum: 1, maximum: 50 } },
        ],
        responses: { 200: reply('A page of doctors. The X-Cache header shows HIT or MISS.', 'DoctorList') },
      },
    },
    '/api/doctors/{id}': {
      get: {
        tags: ['Catalog'],
        summary: 'One doctor\'s details (cached 5 minutes)',
        parameters: [idParam('id', 1)],
        responses: {
          200: reply('Doctor details including clinic address', 'DoctorDetail'),
          400: error('Invalid doctor id'),
          404: error('Doctor not found'),
        },
      },
    },
    '/api/doctors/{id}/slots': {
      get: {
        tags: ['Catalog'],
        summary: 'Free slots for a doctor on a day (cached 30 seconds)',
        description: 'Only slots with no confirmed appointment are returned. The date is interpreted in Indian time.',
        parameters: [idParam('id', 1), dateQuery(true, 'Day as YYYY-MM-DD')],
        responses: { 200: reply('Free slots for that day', 'SlotList'), 400: error('Invalid doctor id or date') },
      },
    },

    '/api/appointments': {
      post: {
        tags: ['Appointments'],
        summary: 'Book a slot (patients only)',
        description:
          'Only one confirmed appointment can exist per slot. If two patients book at the same moment, ' +
          'the database accepts one and the other receives 409.',
        security: secured,
        requestBody: body({
          type: 'object',
          required: ['slotId'],
          properties: { slotId: { type: 'integer', example: 101 } },
        }),
        responses: {
          201: reply('Appointment confirmed', 'Booking'),
          400: error('slotId missing or not a number'),
          401: unauthorized,
          403: forbidden,
          404: error('Slot not found or already started'),
          409: error('Slot already booked'),
        },
      },
    },
    '/api/appointments/mine': {
      get: {
        tags: ['Appointments'],
        summary: 'My appointments (patients only)',
        security: secured,
        responses: {
          200: {
            description: 'All my appointments, newest first',
            content: json({
              type: 'object',
              properties: { appointments: { type: 'array', items: ref('MyAppointment') } },
            }),
          },
          401: unauthorized,
          403: forbidden,
        },
      },
    },
    '/api/appointments/{id}': {
      delete: {
        tags: ['Appointments'],
        summary: 'Cancel my confirmed appointment (patients only)',
        description: 'The slot becomes free again immediately.',
        security: secured,
        parameters: [idParam('id', 1)],
        responses: {
          200: reply('Appointment cancelled'),
          400: error('Invalid appointment id'),
          401: unauthorized,
          403: forbidden,
          404: error('No confirmed appointment of yours found'),
        },
      },
    },

    '/api/portal/slots': {
      post: {
        tags: ['Doctor portal'],
        summary: 'Create slots for a day (doctors only)',
        description:
          'Creates back-to-back slots between startTime and endTime in Indian time. Slots that already ' +
          'exist or are in the past are skipped, so repeating the request is safe. Maximum 48 slots per request.',
        security: secured,
        requestBody: body({
          type: 'object',
          required: ['date', 'startTime', 'endTime'],
          properties: {
            date: { type: 'string', format: 'date', example: tomorrow },
            startTime: { type: 'string', example: '14:00', description: 'HH:MM, 24-hour' },
            endTime: { type: 'string', example: '17:00', description: 'HH:MM, 24-hour' },
            durationMinutes: { type: 'integer', minimum: 10, maximum: 120, default: 30 },
          },
        }),
        responses: {
          201: {
            description: 'Slots created (created may be 0 if they already existed)',
            content: json({
              type: 'object',
              properties: { created: { type: 'integer' }, slots: { type: 'array', items: ref('Slot') } },
            }),
          },
          400: error('Invalid date, time or duration, or too many slots'),
          401: unauthorized,
          403: forbidden,
        },
      },
      get: {
        tags: ['Doctor portal'],
        summary: 'My slots on a day, with a booked flag (doctors only)',
        security: secured,
        parameters: [dateQuery(true, 'Day as YYYY-MM-DD')],
        responses: {
          200: {
            description: 'My slots that day',
            content: json({
              type: 'object',
              properties: {
                date: { type: 'string' },
                slots: { type: 'array', items: ref('PortalSlot') },
              },
            }),
          },
          400: error('Invalid date'),
          401: unauthorized,
          403: forbidden,
        },
      },
    },
    '/api/portal/slots/{id}': {
      delete: {
        tags: ['Doctor portal'],
        summary: 'Remove one of my slots (doctors only)',
        description: 'Only works for slots that have never had an appointment, to protect booking history.',
        security: secured,
        parameters: [idParam('id', 101)],
        responses: {
          200: reply('Slot removed'),
          400: error('Invalid slot id'),
          401: unauthorized,
          403: forbidden,
          409: error('Slot not found, not yours, or it has appointments'),
        },
      },
    },
    '/api/portal/appointments': {
      get: {
        tags: ['Doctor portal'],
        summary: 'Appointments booked with me (doctors only)',
        security: secured,
        parameters: [dateQuery(false, 'Optional day filter as YYYY-MM-DD')],
        responses: {
          200: {
            description: 'My appointments, newest first (up to 200)',
            content: json({
              type: 'object',
              properties: { appointments: { type: 'array', items: ref('PortalAppointment') } },
            }),
          },
          400: error('Invalid date'),
          401: unauthorized,
          403: forbidden,
        },
      },
    },

    '/api/admin/stats': {
      get: {
        tags: ['Admin'],
        summary: 'Platform statistics (admins only)',
        security: secured,
        responses: { 200: reply('Counts', 'AdminStats'), 401: unauthorized, 403: forbidden },
      },
    },
    '/api/admin/lookups': {
      get: {
        tags: ['Admin'],
        summary: 'Specialty and clinic ids for forms (admins only)',
        security: secured,
        responses: { 200: reply('Specialties and clinics with ids', 'Lookups'), 401: unauthorized, 403: forbidden },
      },
    },
    '/api/admin/specialties': {
      post: {
        tags: ['Admin'],
        summary: 'Add a specialty (admins only)',
        security: secured,
        requestBody: body({
          type: 'object',
          required: ['name'],
          properties: { name: { type: 'string', example: 'Oncology' } },
        }),
        responses: {
          201: reply('Specialty created'),
          400: error('Name is required'),
          401: unauthorized,
          403: forbidden,
          409: error('Specialty already exists'),
        },
      },
    },
    '/api/admin/clinics': {
      post: {
        tags: ['Admin'],
        summary: 'Add a clinic (admins only)',
        security: secured,
        requestBody: body({
          type: 'object',
          required: ['name', 'city', 'address'],
          properties: {
            name: { type: 'string', example: 'Lakeside Clinic' },
            city: { type: 'string', example: 'Bengaluru' },
            address: { type: 'string', example: '12, Lake Road, Indiranagar' },
          },
        }),
        responses: {
          201: reply('Clinic created'),
          400: error('name, city and address are required'),
          401: unauthorized,
          403: forbidden,
        },
      },
    },
    '/api/admin/doctors': {
      post: {
        tags: ['Admin'],
        summary: 'Add a doctor (admins only)',
        description:
          'Creates the doctor\'s login account and profile together in one database transaction. ' +
          'Use /api/admin/lookups to get valid specialtyId and clinicId values.',
        security: secured,
        requestBody: body({
          type: 'object',
          required: ['name', 'email', 'password', 'specialtyId', 'clinicId', 'experienceYears', 'consultationFee'],
          properties: {
            name: { type: 'string', example: 'Dr. Asha Rao' },
            email: { type: 'string', example: 'asha.rao@medislot.com' },
            password: { type: 'string', minLength: 8, example: 'ChangeMe123' },
            specialtyId: { type: 'integer', example: 1 },
            clinicId: { type: 'integer', example: 1 },
            experienceYears: { type: 'integer', example: 8 },
            consultationFee: { type: 'number', example: 600 },
          },
        }),
        responses: {
          201: {
            description: 'Doctor created',
            content: json({
              type: 'object',
              properties: { id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' } },
            }),
          },
          400: error('Missing or invalid fields, or unknown specialtyId or clinicId'),
          401: unauthorized,
          403: forbidden,
          409: error('Email already registered'),
        },
      },
    },
  },
};