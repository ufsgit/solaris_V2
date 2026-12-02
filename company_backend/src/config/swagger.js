const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Solaris V2 Company Backend API',
    version: '1.0.0',
    description: 'API for resolving company URLs by company code.',
  },
  servers: [
    {
      url: `http://localhost:${process.env.PORT || 5001}`,
      description: 'Local server',
    },
  ],
  paths: {
    '/api/company/companycode': {
      post: {
        summary: 'Get company URL by company code',
        tags: ['Company'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['companyCode'],
                properties: {
                  companyCode: {
                    type: 'string',
                    example: 'SOLARIS',
                    description: 'The unique company code entered by the user',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Active company record found',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        companyurl_id: { type: 'integer', example: 1 },
                        company_code: { type: 'string', example: 'ACME' },
                        company_url: { type: 'string', example: 'https://api.acme.com' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: {
            description: 'Missing or empty company_code',
          },
          404: {
            description: 'Invalid or inactive company code',
          },
          500: {
            description: 'Internal server error',
          },
        },
      },
    },
  },
};

module.exports = swaggerSpec;

