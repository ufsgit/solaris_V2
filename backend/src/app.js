const path = require('path');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const webAuthRoutes = require('./modules/web/auth/auth.routes');
const webDashboardRoutes = require('./modules/web/dashboard/dashboard.routes');
const sharedCompanyConfigRoutes = require('./modules/shared/companyconfig/companyconfig.routes');
const sharedLeadsRoutes = require('./modules/shared/leads/leads.routes');
const webUsersRoutes = require('./modules/web/users/users.routes');
const webLeadsRoutes = require('./modules/web/leads/leads.routes');

const mobileAuthRoutes = require('./modules/mobile/auth/auth.routes');
const mobileLeadsRoutes = require('./modules/mobile/leads/leads.routes');
const webCompaniesRoutes = require('./modules/web/companies/companies.routes');
const webEnquiryForRoutes = require('./modules/web/enquiry-for/enquiry-for.routes');
const webStatusRoutes = require('./modules/web/status/status.routes');
const webCustomSectionsRoutes = require('./modules/web/custom-fields/custom-sections/custom-sections.routes');
const webCustomFieldsRoutes = require('./modules/web/custom-fields/custom-fields/custom-fields.routes');
const webDepartmentsRoutes = require('./modules/web/departments/departments.routes');
const webBranchesRoutes = require('./modules/web/branches/branches.routes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// Shared routes
app.use('/api/shared/companyconfig', sharedCompanyConfigRoutes);
app.use('/api/shared/leads', sharedLeadsRoutes);

// Web routes
app.use('/api/web/auth', webAuthRoutes);
app.use('/api/web/dashboard', webDashboardRoutes);
app.use('/api/web/leads', webLeadsRoutes);
app.use('/api/web/users', webUsersRoutes);
app.use('/api/web/companies', webCompaniesRoutes);
app.use('/api/web/enquiry-for', webEnquiryForRoutes);
app.use('/api/web/departments', webDepartmentsRoutes);
app.use('/api/web/branches', webBranchesRoutes);
app.use('/api/web/status', webStatusRoutes);
app.use('/api/web/custom-fields', webCustomSectionsRoutes);
app.use('/api/web/custom-fields', webCustomFieldsRoutes);

// Mobile routes
app.use('/api/mobile/auth', mobileAuthRoutes);
app.use('/api/mobile/leads', mobileLeadsRoutes);

module.exports = app;
