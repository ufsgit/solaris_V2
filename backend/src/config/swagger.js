const port = process.env.PORT || 5000;

const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Solaris V2 Backend API',
    version: '1.0.0',
    description:
      'Main Backend API for Solaris V2 including Shared, Web (CRM, Masters, Multi-Channel Chatbot, Social Accounts, Website Widgets, Agent Inbox, Analytics), and Mobile endpoints.',
  },
  servers: [
    {
      url: process.env.PUBLIC_BASE_URL || `http://localhost:${port}`,
      description: 'Active server',
    },
  ],
  tags: [
    { name: 'Shared', description: 'Shared / common endpoints' },
    { name: 'Web', description: 'Web application endpoints (/api/web/*)' },
    { name: 'Mobile', description: 'Mobile application endpoints (/api/mobile/*)' },
    { name: 'Web Chatbot', description: 'Web Chatbot management, inbox, widgets & analytics (/api/web/*)' },
    { name: 'Webhooks (Public)', description: 'Meta WhatsApp / Facebook / Instagram webhooks' },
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
      LoginRequest: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username: { type: 'string', example: 'adm' },
          password: { type: 'string', format: 'password', example: '123456' },
          companyCode: { type: 'string', example: 'SOLARIS' },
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
                  role: { type: 'string', example: 'admin' },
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
      MobileLeadSummary: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          leadCode: { type: 'string', example: 'L000001' },
          leadName: { type: 'string', example: 'Rahul Sharma' },
          countryCode: { type: 'string', example: '+91' },
          phone: { type: 'string', example: '9876543210' },
          enquiryFor: { type: 'string', example: 'Solar Rooftop 5kW' },
          statusName: { type: 'string', example: 'New' },
          isFollow: { type: 'boolean', example: true },
          color: { type: 'string', example: '#2563eb' },
          priority: { type: 'string', example: 'High' },
          assignedTo: { type: 'string', example: 'Admin User' },
          followUpDate: { type: 'string', example: '2026-12-08T10:30' },
          dateAdded: { type: 'string', example: '7/12/2026' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      MobileLeadListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Leads loaded successfully.' },
          data: {
            type: 'array',
            items: { $ref: '#/components/schemas/MobileLeadSummary' },
          },
          pagination: {
            type: 'object',
            properties: {
              page: { type: 'integer', example: 1 },
              limit: { type: 'integer', example: 10 },
              total: { type: 'integer', example: 25 },
              totalPages: { type: 'integer', example: 3 },
            },
          },
        },
      },
      SharedLeadCreateRequest: {
        type: 'object',
        required: ['leadName', 'phone'],
        properties: {
          leadName: { type: 'string', example: 'Rahul Sharma' },
          countryCode: { type: 'string', example: '+91' },
          phone: { type: 'string', example: '9876543210' },
          email: { type: 'string', example: 'rahul@example.com' },
          address: { type: 'string', example: 'MG Road, Bengaluru' },
          assignedToName: { type: 'string', example: 'Admin User' },
          userList: { type: 'string', example: '' },
          companyName: { type: 'string', example: 'Solaris Energy Pvt Ltd' },
          branchName: { type: 'string', example: 'Head Office' },
          departmentName: { type: 'string', example: 'Sales' },
          enquiryForName: { type: 'string', example: 'Solar Rooftop 5kW' },
          statusName: { type: 'string', example: 'New' },
          statusTypeName: { type: 'string', example: 'Open' },
          priorityName: { type: 'string', example: 'High' },
          followUpDate: { type: 'string', example: '2026-12-08T10:30' },
          lossReason: { type: 'string', example: '' },
          isFollow: { type: 'boolean', example: true },
          createdByUserId: { type: 'integer', example: 1 },
          createdByUserName: { type: 'string', example: 'Admin User' },
        },
      },
      SharedLeadSaveResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Lead saved successfully.' },
          data: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 21 },
              leadCode: { type: 'string', example: 'L000021' },
              leadName: { type: 'string', example: 'Rahul Sharma' },
              countryCode: { type: 'string', example: '+91' },
              phone: { type: 'string', example: '9876543210' },
              phoneNumber: { type: 'string', example: '9876543210' },
              email: { type: 'string', example: 'rahul@example.com' },
              address: { type: 'string', example: 'MG Road, Bengaluru' },
              assignedTo: { type: 'string', example: 'Admin User' },
              assignedToName: { type: 'string', example: 'Admin User' },
              companyName: { type: 'string', example: 'Solaris Energy Pvt Ltd' },
              branchName: { type: 'string', example: 'Head Office' },
              departmentName: { type: 'string', example: 'Sales' },
              enquiryFor: { type: 'string', example: 'Solar Rooftop 5kW' },
              enquiryForName: { type: 'string', example: 'Solar Rooftop 5kW' },
              statusName: { type: 'string', example: 'New' },
              isFollow: { type: 'boolean', example: true },
              color: { type: 'string', example: '#007bff' },
              statusTypeName: { type: 'string', example: 'Open' },
              priority: { type: 'string', example: 'High' },
              priorityName: { type: 'string', example: 'High' },
              followUpDate: { type: 'string', example: '2026-12-08T10:30' },
              createdByUserName: { type: 'string', example: 'Admin User' },
              dateAdded: { type: 'string', example: '7/12/2026' },
            },
          },
        },
      },
      SharedLeadDeleteResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Lead deleted successfully.' },
        },
      },
    },
  },
  paths: {
    '/api/web/auth/web_login': {
      post: {
        tags: ['Web'],
        summary: 'Web Login',
        description:
          'Authenticates an active, non-deleted user for web login using the login_web stored procedure.',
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
        description:
          'Authenticates an active, non-deleted user with app login enabled using the login_mobile stored procedure.',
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
    '/api/mobile/leads/mobileleadslist': {
      get: {
        tags: ['Mobile'],
        summary: 'Mobile Leads List (Lightweight)',
        description:
          'Returns a paginated lightweight list of active leads with only the essential summary fields for mobile users.',
        parameters: [
          {
            in: 'query',
            name: 'page',
            schema: { type: 'integer', default: 1, minimum: 1 },
            description: 'Page number',
          },
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
            description: 'Items per page (max 100)',
          },
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
            description: 'Search by lead name, phone, email, or assignee name',
          },
          {
            in: 'query',
            name: 'status',
            schema: { type: 'string' },
            description: 'Filter by statusName',
          },
          {
            in: 'query',
            name: 'priority',
            schema: { type: 'string' },
            description: 'Filter by priorityName',
          },
          {
            in: 'query',
            name: 'assignedTo',
            schema: { type: 'integer' },
            description: 'Filter by assigned user_id',
          },
        ],
        responses: {
          200: {
            description: 'Mobile leads loaded successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/MobileLeadListResponse' },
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
    '/api/shared/leads': {
      post: {
        tags: ['Shared'],
        summary: 'Add Lead',
        description:
          'Creates a new lead directly in Node via parameterized SQL, resolving status, priority, assignee, company, branch, department, and enquiry_for references.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/SharedLeadCreateRequest' },
            },
          },
        },
        responses: {
          201: {
            description: 'Lead saved successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SharedLeadSaveResponse' },
              },
            },
          },
          400: {
            description: 'Missing required fields (leadName or phone)',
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
    '/api/shared/leads/{id}': {
      put: {
        tags: ['Shared'],
        summary: 'Edit Lead',
        description:
          'Updates an existing active lead by lead_id directly in Node via parameterized SQL, resolving status, priority, assignee, company, branch, department, and enquiry_for references.',
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer', minimum: 1, example: 1 },
            description: 'Lead ID to update',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/SharedLeadCreateRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Lead updated successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SharedLeadSaveResponse' },
              },
            },
          },
          400: {
            description: 'Invalid lead ID or missing required fields (leadName or phone)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'Lead not found',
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
      delete: {
        tags: ['Shared'],
        summary: 'Delete Lead',
        description:
          'Soft-deletes an active lead by lead_id directly in Node via parameterized SQL (`is_deleted = 1`).',
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer', minimum: 1, example: 1 },
            description: 'Lead ID to delete',
          },
        ],
        responses: {
          200: {
            description: 'Lead deleted successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SharedLeadDeleteResponse' },
              },
            },
          },
          400: {
            description: 'Invalid lead ID',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'Lead not found',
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
          200: { description: 'Company config loaded' },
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
    '/api/web/dashboard/summary': {
      get: {
        tags: ['Web'],
        summary: 'Dashboard Summary',
        description:
          'Aggregates KPIs, counts, time-series, and status breakdowns from leads, lead_followups, status, status_types, and status_view_types.',
        parameters: [
          {
            in: 'query',
            name: 'period',
            schema: { type: 'string', enum: ['7d', '30d', '90d', 'all'], default: '30d' },
          },
          { in: 'query', name: 'search', schema: { type: 'string' } },
          { in: 'query', name: 'viewInId', schema: { type: 'integer' } },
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
    '/api/web/users': {
      get: {
        tags: ['Web Chatbot', 'Web'],
        security: [{ bearerAuth: [] }],
        summary: 'List company users (pass ?role=agent for inbox assignment list)',
        responses: { 200: { description: 'Users list' } },
      },
    },
    '/api/web/chatbots': {
      get: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'List chatbots for current company (Admin)',
        responses: { 200: { description: 'Chatbot list' } },
      },
      post: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Create chatbot (Admin)',
        responses: { 201: { description: 'Chatbot created' } },
      },
    },
    '/api/web/chatbots/{id}': {
      get: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Get chatbot with flow JSON (Admin)',
        responses: { 200: { description: 'Chatbot details' } },
      },
      put: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Update chatbot metadata and/or flow JSON (Admin)',
        responses: { 200: { description: 'Chatbot updated' } },
      },
      delete: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Delete chatbot (Admin)',
        responses: { 200: { description: 'Chatbot deleted' } },
      },
    },
    '/api/web/chatbots/{id}/test': {
      post: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Dry-run test chatbot flow without external channel calls (Admin)',
        responses: { 200: { description: 'Simulated bot reply' } },
      },
    },
    '/api/web/social-accounts': {
      get: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'List connected WhatsApp / Facebook / Instagram accounts (Admin)',
        responses: { 200: { description: 'Accounts list' } },
      },
      post: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Connect a social channel account (Admin)',
        responses: { 201: { description: 'Account connected' } },
      },
    },
    '/api/web/social-accounts/{id}': {
      put: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Update a connected social account (Admin)',
        responses: { 200: { description: 'Account updated' } },
      },
      delete: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Delete a connected social account (Admin)',
        responses: { 200: { description: 'Account deleted' } },
      },
    },
    '/api/web/widget': {
      get: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'List company website widgets (Admin)',
        responses: { 200: { description: 'Widget list' } },
      },
      post: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Create website widget (Admin)',
        responses: { 201: { description: 'Widget created' } },
      },
    },
    '/api/web/widget/{id}': {
      put: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Update website widget (Admin)',
        responses: { 200: { description: 'Widget updated' } },
      },
      delete: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Delete website widget (Admin)',
        responses: { 200: { description: 'Widget deleted' } },
      },
    },
    '/api/widget/{token}/embed.js': {
      get: {
        tags: ['Web Chatbot'],
        summary: 'Serve public embeddable widget script',
        responses: { 200: { description: 'JavaScript embed bundle' } },
      },
    },
    '/api/widget/{token}/message': {
      post: {
        tags: ['Web Chatbot'],
        summary: 'Send visitor message to widget chatbot',
        responses: { 200: { description: 'Bot JSON reply' } },
      },
    },
    '/api/webhooks/whatsapp': {
      get: { tags: ['Webhooks (Public)'], summary: 'Verify WhatsApp webhook' },
      post: { tags: ['Webhooks (Public)'], summary: 'Receive WhatsApp webhook events' },
    },
    '/api/webhooks/facebook': {
      get: { tags: ['Webhooks (Public)'], summary: 'Verify Facebook webhook' },
      post: { tags: ['Webhooks (Public)'], summary: 'Receive Facebook webhook events' },
    },
    '/api/webhooks/instagram': {
      get: { tags: ['Webhooks (Public)'], summary: 'Verify Instagram webhook' },
      post: { tags: ['Webhooks (Public)'], summary: 'Receive Instagram webhook events' },
    },
    '/api/web/conversations': {
      get: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'List conversations (?status=&assigned=&channel=&search=)',
        responses: { 200: { description: 'Conversation list' } },
      },
    },
    '/api/web/conversations/agents': {
      get: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'List assignable agents for current company',
        responses: { 200: { description: 'Assignable agents list' } },
      },
    },
    '/api/web/conversations/{id}': {
      put: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Update conversation status, assignedTo, or markRead',
        responses: { 200: { description: 'Conversation updated' } },
      },
    },
    '/api/web/conversations/{id}/messages': {
      get: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Get conversation messages, contact details, and 24h window status',
        responses: { 200: { description: 'Conversation thread' } },
      },
      post: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Send agent reply (enforces Meta 24h window)',
        responses: { 201: { description: 'Reply sent' } },
      },
    },
    '/api/web/conversations/{id}/contact': {
      put: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Update contact details/tags/opt-in status',
        responses: { 200: { description: 'Contact updated' } },
      },
    },
    '/api/web/conversations/{id}/convert-lead': {
      post: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Link or convert chat contact into a Solaris V2 CRM lead',
        responses: { 200: { description: 'Lead linked' } },
      },
    },
    '/api/web/analytics/chatbots/{id}': {
      get: {
        tags: ['Web Chatbot'],
        security: [{ bearerAuth: [] }],
        summary: 'Get chatbot active sessions and drop-off by current_node_id (Admin)',
        responses: { 200: { description: 'Chatbot analytics' } },
      },
    },
  },
};

module.exports = swaggerSpec;
