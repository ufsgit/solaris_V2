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
  paths: {},
};

module.exports = swaggerSpec;

