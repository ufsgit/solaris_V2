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

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/company', companyRoutes);

module.exports = app;
