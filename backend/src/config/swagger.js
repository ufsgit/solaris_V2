const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Solaris V2 Backend API',
    version: '1.0.0',
    description: 'Main Backend API for Solaris V2.',
  },
  servers: [
    {
      url: `http://localhost:${process.env.PORT || 5000}`,
      description: 'Local server',
    },
  ],
  tags: [
    { name: 'Shared', description: 'Shared / common endpoints' },
    { name: 'Web', description: 'Web application endpoints (/api/web/*)' },
    { name: 'Mobile', description: 'Mobile application endpoints (/api/mobile/*)' },
  ],
  components: {
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username: {
            type: 'string',
            example: 'adm',
          },
          password: {
            type: 'string',
            format: 'password',
            example: '123456',
          },
          companyCode: {
            type: 'string',
            example: 'SOLARIS',
          },
        },
      },
      LoginSuccessResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Login successful.' },
          data: {
            type: 'object',
            properties: {
              token: { type: 'string' },
              user: {
                type: 'object',
                properties: {
                  id: { type: 'integer', example: 1 },
                  username: { type: 'string', example: 'adm' },
                  userName: { type: 'string', example: 'Admin User' },
                  email: { type: 'string', nullable: true, example: 'admin@solaris.com' },
                  companyId: { type: 'integer', example: 1 },
                  companyName: { type: 'string', example: 'Solaris Energy Pvt Ltd' },
                  companyCode: { type: 'string', example: 'SOLARIS' },
                  branchName: { type: 'string', example: 'Head Office' },
                  departmentName: { type: 'string', example: 'Administration' },
                  role: { type: 'string', example: 'Admin' },
                },
              },
            },
          },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Invalid username or password.' },
        },
      },
    },
  },
  paths: {
    '/api/web/auth/web_login': {
      post: {
        tags: ['Web'],
        summary: 'Web Login',
        description: 'Authenticates an active, non-deleted user for web login using the web_login stored procedure.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginSuccessResponse' },
              },
            },
          },
          400: {
            description: 'Username and password are required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Invalid username or password',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          500: {
            description: 'Server error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/mobile/auth/mobile_login': {
      post: {
        tags: ['Mobile'],
        summary: 'Mobile Login',
        description: 'Authenticates an active, non-deleted user with app login enabled using the mobile_login stored procedure.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginSuccessResponse' },
              },
            },
          },
          400: {
            description: 'Username and password are required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Invalid username, password, or mobile login is not enabled',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          500: {
            description: 'Server error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/shared/companyconfig': {
      get: {
        tags: ['Shared'],
        summary: 'Get Company Config',
        description: 'Returns company name and company logo path from backend environment configuration.',
        responses: {
          200: {
            description: 'Company config loaded',
          },
          500: {
            description: 'Server error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/dashboard/summary': {
      get: {
        tags: ['Shared'],
        summary: 'Dashboard Summary',
        description: 'Aggregates KPIs, counts, time-series, and status breakdowns from leads, lead_followups, status, status_types, and status_view_types.',
        parameters: [
          {
            in: 'query',
            name: 'period',
            schema: { type: 'string', enum: ['7d', '30d', '90d', 'all'], default: '30d' },
          },
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
          },
          {
            in: 'query',
            name: 'viewInId',
            schema: { type: 'integer' },
          },
        ],
        responses: {
          200: { description: 'Dashboard summary loaded' },
          500: {
            description: 'Server error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
  },
};

module.exports = swaggerSpec;

