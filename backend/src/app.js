const path = require('path');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const webAuthRoutes = require('./modules/web/auth/auth.routes');
const webDashboardRoutes = require('./modules/web/dashboard/dashboard.routes');
const sharedCompanyConfigRoutes = require('./modules/shared/companyconfig/companyconfig.routes');
const webUsersRoutes = require('./modules/web/users/users.routes');
const webLeadsRoutes = require('./modules/web/leads/leads.routes');

const mobileAuthRoutes = require('./modules/mobile/auth/auth.routes');
const enquiryForRoutes = require('./modules/enquiry-for/enquiry-for.routes');
const statusRoutes = require('./modules/status/status.routes');
const departmentsRoutes = require('./modules/departments/departments.routes');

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
app.use('/api/shared/companyconfig', sharedCompanyConfigRoutes);
app.use('/api/web/auth', webAuthRoutes);
app.use('/api/web/dashboard', webDashboardRoutes);
app.use('/api/web/leads', webLeadsRoutes);
app.use('/api/web/users', webUsersRoutes);
app.use('/api/mobile/auth', mobileAuthRoutes);
app.use('/api/enquiry-for', enquiryForRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/departments', departmentsRoutes);
app.use('/api/status', statusRoutes);

module.exports = app;
