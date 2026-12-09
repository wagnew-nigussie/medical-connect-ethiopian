const env = require('../config/env');

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Medical Connect Ethiopia API',
    version: '1.0.0',
    description:
      'REST API for healthcare provider directory search, appointment booking, feedback, notifications, and sysadmin moderation.',
  },
  servers: [
    {
      url: `http://localhost:${env.port || 5000}/api/v1`,
      description: 'API v1 base URL',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ApiError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'FORBIDDEN_ROLE' },
              message: { type: 'string', example: 'Insufficient permissions' },
            },
          },
        },
      },
      UserStatusUpdate: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['active', 'suspended', 'pending'] },
          reason: { type: 'string', example: 'Policy review' },
        },
      },
      VerificationDecision: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['verified', 'rejected', 'suspended'] },
          note: { type: 'string', example: 'Credentials verified' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API and PostgreSQL connection health',
        security: [],
        responses: {
          200: { description: 'Service and database healthy' },
        },
      },
    },
    '/admin/overview': {
      get: {
        tags: ['Admin'],
        summary: 'Get platform entity counts (sysadmin only)',
        responses: {
          200: { description: 'Overview counts returned' },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } },
          403: { description: 'Forbidden for non-sysadmin roles', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } },
        },
      },
    },
    '/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'List users with role, status, and pagination filters (sysadmin only)',
        parameters: [
          { name: 'role', in: 'query', schema: { type: 'string', enum: ['patient', 'doctor', 'facility_admin', 'sysadmin'] } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'suspended', 'pending'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
        ],
        responses: {
          200: { description: 'Paginated user list returned' },
        },
      },
    },
    '/admin/users/{id}/status': {
      patch: {
        tags: ['Admin'],
        summary: 'Update user status and write an audit log entry (sysadmin only)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UserStatusUpdate' },
            },
          },
        },
        responses: {
          200: { description: 'User status updated' },
          400: { description: 'Invalid input or self-suspension attempt' },
          404: { description: 'User not found' },
        },
      },
    },
    '/admin/doctors/{id}/verify': {
      patch: {
        tags: ['Admin'],
        summary: 'Update doctor verification status and audit log (sysadmin only)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/VerificationDecision' },
            },
          },
        },
        responses: {
          200: { description: 'Doctor verification updated' },
          404: { description: 'Doctor profile not found' },
        },
      },
    },
    '/admin/facilities/{id}/verify': {
      patch: {
        tags: ['Admin'],
        summary: 'Update facility status and audit log (sysadmin only)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/VerificationDecision' },
            },
          },
        },
        responses: {
          200: { description: 'Facility status updated' },
          404: { description: 'Facility not found' },
        },
      },
    },
  },
};

module.exports = swaggerSpec;