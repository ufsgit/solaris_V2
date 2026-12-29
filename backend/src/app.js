const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const { UPLOAD_DIR } = require('./config/upload');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

// `Shared` routes
const sharedCompanyConfigRoutes = require('./modules/shared/companyconfig/companyconfig.routes');
const sharedDropdownRoutes = require('./modules/shared/dropdown/dropdown.routes');
const sharedLeadsRoutes = require('./modules/shared/leads/leads.routes');
const sharedLeadImportRoutes = require('./modules/shared/lead-import/lead-import.routes');
const sharedFollowupRoutes = require('./modules/shared/followup/followup.routes');
const sharedLeadDocumentRoutes = require('./modules/shared/lead_document/lead_document.routes');
const sharedTaskProcessFlowRoutes = require('./modules/shared/task-process-flow/task-process-flow.routes');
const sharedTaskTypeRoutes = require('./modules/shared/task-type/task-type.routes');
const sharedDocumentsRoutes = require('./modules/shared/documents/documents.routes');
const sharedTasksRoutes = require('./modules/shared/tasks/tasks.routes');

// Web routes
const webAuthRoutes = require('./modules/web/auth/auth.routes');
const authMiddleware = require('./middleware/auth.middleware');
const webDashboardRoutes = require('./modules/web/dashboard/dashboard.routes');
const webUsersRoutes = require('./modules/web/users/users.routes');
const webLeadsRoutes = require('./modules/web/leads/leads.routes');
const webReportsRoutes = require('./modules/web/reports/reports.routes');
const webPrintPendingRoutes = require('./modules/web/PRINT/PENDING/pending.routes');
const webCompaniesRoutes = require('./modules/web/companies/companies.routes');
const webEnquiryForRoutes = require('./modules/web/enquiry-for/enquiry-for.routes');
const webStatusRoutes = require('./modules/web/status/status.routes');
const webCustomSectionsRoutes = require('./modules/web/custom-fields/custom-sections/custom-sections.routes');
const webCustomFieldsRoutes = require('./modules/web/custom-fields/custom-fields/custom-fields.routes');
const webEfMappingsRoutes = require('./modules/web/ef-mappings/ef-mappings.routes');
const webDepartmentsRoutes = require('./modules/web/departments/departments.routes');
const webProcessFlowRoutes = require('./modules/web/process-flow/process-flow.routes');
const webTaskTypeRoutes = require('./modules/web/task-type/task-type.routes');
const webDocumentCategoryRoutes = require('./modules/web/document-category/document-category.routes');
const webBranchesRoutes = require('./modules/web/branches/branches.routes');
const webItemsRoutes = require('./modules/web/items/items.routes');
const webGoodsReceiptsRoutes = require('./modules/web/goods-receipts/goods-receipts.routes');
const webDropdownRoutes = require('./modules/web/dropdown/dropdown.routes');
const webSourceRoutes = require('./modules/web/source/source.routes');
const webItemCategoriesRoutes = require('./modules/web/item-categories/item-categories.routes');
const webCampaignRoutes = require('./modules/web/campaign/campaign.routes');
const webCampaignCustomFieldsRoutes = require('./modules/web/campaign-custom-fields/campaign-custom-fields.routes');
const webLeadChatbotRoutes = require('./modules/web/lead-chatbot/lead-chatbot.routes');
const webIntegrationRoutes = require('./modules/web/integration/integration.routes');
const webPurchaseOrdersRoutes = require('./modules/web/purchase-orders/purchase-orders.routes');
const webPurchaseInvoicesRoutes = require('./modules/web/purchase-invoices/purchase-invoices.routes');
const webPurchaseReturnsRoutes = require('./modules/web/purchase-returns/purchase-returns.routes');

// Web Chatbot routes (inside modules/web/chatbot)
const webChatbotsRoutes = require('./modules/web/chatbot/chatbots/chatbots.routes');
const webSocialAccountsRoutes = require('./modules/web/chatbot/social-accounts/social-accounts.routes');
const webWidgetsRoutes = require('./modules/web/chatbot/widgets/widgets.routes');
const webWebhooksRoutes = require('./modules/web/chatbot/webhooks/webhooks.routes');
const webInboxRoutes = require('./modules/web/chatbot/inbox/inbox.routes');
const webAnalyticsRoutes = require('./modules/web/chatbot/analytics/analytics.routes');
const webChatbotQuestionsRoutes = require('./modules/web/chatbot/questions/questions.routes');

// Mobile routes
const mobileAuthRoutes = require('./modules/mobile/auth/auth.routes');
const mobileLeadsRoutes = require('./modules/mobile/leads/leads.routes');

const app = express();

// Trust first proxy (for accurate req.ip behind ngrok / reverse proxy)
app.set('trust proxy', 1);

// Security headers (cross-origin resource policy allows /uploads & public widget embed.js)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

function getAllowedFrontendOrigins() {
  const raw = [
    process.env.FRONTEND_URL || 'http://localhost:4200',
    process.env.MOBILE_URL || '',
    process.env.PUBLIC_BASE_URL || '',
  ]
    .filter(Boolean)
    .join(',');

  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

function isLocalOrMobileDevOrigin(origin) {
  if (process.env.NODE_ENV === 'production') return false;
  return (
    /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d+\.\d+)(:\d+)?$/i.test(origin) ||
    /^(capacitor|ionic):\/\/localhost$/i.test(origin)
  );
}

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

// Capture rawBody buffer for Meta webhook HMAC-SHA256 verification
app.use(
  express.json({
    limit: '5mb',
    verify: (req, _res, buf) => {
      if (
        req.originalUrl &&
        (req.originalUrl.startsWith('/api/webhooks') ||
          req.originalUrl.startsWith('/api/web/webhooks'))
      ) {
        req.rawBody = buf;
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`
    );
  });
  next();
});

// Static media & logo uploads
app.use('/uploads', express.static(UPLOAD_DIR));

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Shared routes
app.use('/api/shared/companyconfig', sharedCompanyConfigRoutes);
app.use('/api/shared/dropdown', sharedDropdownRoutes);
app.use('/api/shared/leads', sharedLeadsRoutes);
app.use('/api/shared/lead-import', sharedLeadImportRoutes);
app.use('/api/shared/followup', sharedFollowupRoutes);
app.use('/api/shared/lead-document', sharedLeadDocumentRoutes);
app.use('/api/shared/task-process-flow', sharedTaskProcessFlowRoutes);
app.use('/api/shared/task-type', sharedTaskTypeRoutes);
app.use('/api/shared/documents', sharedDocumentsRoutes);
app.use('/api/shared/tasks', sharedTasksRoutes);

// Web routes
app.use('/api', authMiddleware);
app.use('/api/web/auth', webAuthRoutes);
app.use('/api/web/dashboard', webDashboardRoutes);
app.use('/api/web/leads', webLeadsRoutes);
app.use('/api/web/reports', webReportsRoutes);
app.use('/api/web/print/pending', webPrintPendingRoutes);
app.use('/api/web/users', webUsersRoutes);
app.use('/api/web/companies', webCompaniesRoutes);
app.use('/api/web/enquiry-for', webEnquiryForRoutes);
app.use('/api/web/departments', webDepartmentsRoutes);
app.use('/api/web/process-flow', webProcessFlowRoutes);
app.use('/api/web/task-type', webTaskTypeRoutes);
app.use('/api/web/documents', sharedDocumentsRoutes);
app.use('/api/web/document-category', webDocumentCategoryRoutes);
app.use('/api/web/branches', webBranchesRoutes);
app.use('/api/web/items', webItemsRoutes);
app.use('/api/web/goods-receipts', webGoodsReceiptsRoutes);
app.use('/api/web/dropdown', webDropdownRoutes);
app.use('/api/web/status', webStatusRoutes);
app.use('/api/web/custom-fields', webCustomSectionsRoutes);
app.use('/api/web/custom-fields', webCustomFieldsRoutes);
app.use('/api/web/custom-fields/ef-mappings', webEfMappingsRoutes);
app.use('/api/web/source', webSourceRoutes);
app.use('/api/web/item-categories', webItemCategoriesRoutes);
app.use('/api/web/campaign', webCampaignRoutes);
app.use('/api/web/campaign-custom-fields', webCampaignCustomFieldsRoutes);
app.use('/api/web/lead-chatbot', webLeadChatbotRoutes);
app.use('/api/web/integrations', webIntegrationRoutes);
app.use('/api/web/tasks', sharedTasksRoutes);
app.use('/api/web/purchase-orders', webPurchaseOrdersRoutes);
app.use('/api/web/purchase-invoices', webPurchaseInvoicesRoutes);
app.use('/api/web/purchase-returns', webPurchaseReturnsRoutes);

// Web Chatbot routes
app.use('/api/web/chatbots', webChatbotsRoutes);
app.use('/api/web/social-accounts', webSocialAccountsRoutes);
app.use('/api/web/widget', webWidgetsRoutes);
app.use('/api/web/conversations', webInboxRoutes);
app.use('/api/web/analytics', webAnalyticsRoutes);
app.use('/api/web/chatbot-questions', webChatbotQuestionsRoutes);
app.use('/api/web/webhooks', webWebhooksRoutes);

// Public webhook & widget embed aliases (for Meta callbacks & external widget <script> tags)
app.use('/api/webhooks', webWebhooksRoutes);
app.use('/api/widget', webWidgetsRoutes);

// Mobile routes
app.use('/api/mobile/auth', mobileAuthRoutes);
app.use('/api/mobile/leads', mobileLeadsRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

// Public Privacy Policy page (for Meta App Review / Publish validation)
app.get('/privacy-policy', (_req, res) => {
  res.status(200).type('html').send(
    '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Privacy Policy - Solaris CRM</title></head>' +
    '<body><h1>Privacy Policy</h1><p>Solaris CRM processes messaging and lead inquiries solely to respond to customer support and sales requests.</p>' +
    '<p>Contact: work@ufstechnologies.com</p></body></html>'
  );
});

// Centralized 404 & error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
