/**
 * Live adapter.
 *
 * There is no backend yet (Task 0 risk R6): the legacy build has no API client,
 * no endpoints, and no auth. Each method throws until a real endpoint exists, so
 * switching `VITE_DATA_SOURCE=live` fails loudly and specifically instead of
 * rendering empty screens that look like real zero-value data.
 */

import type { DataAdapter } from '@/data/adapter';
import { NotImplementedError } from '@/data/adapter';

export const liveAdapter: DataAdapter = {
  source: 'live',

  getSession() {
    throw new NotImplementedError('getSession');
  },

  listDemoPersonas() {
    throw new NotImplementedError('listDemoPersonas');
  },

  listNotifications() {
    throw new NotImplementedError('listNotifications');
  },

  markNotificationRead() {
    throw new NotImplementedError('markNotificationRead');
  },

  markAllNotificationsRead() {
    throw new NotImplementedError('markAllNotificationsRead');
  },

  listFaqs() {
    throw new NotImplementedError('listFaqs');
  },

  resetDemoData() {
    throw new NotImplementedError('resetDemoData');
  },

  getDataFreshness() {
    throw new NotImplementedError('getDataFreshness');
  },

  getOnboardingProgress() {
    throw new NotImplementedError('getOnboardingProgress');
  },

  saveOnboardingProgress() {
    throw new NotImplementedError('saveOnboardingProgress');
  },

  completeOnboarding() {
    throw new NotImplementedError('completeOnboarding');
  },

  resetOnboarding() {
    throw new NotImplementedError('resetOnboarding');
  },

  listPortfolioModels() {
    throw new NotImplementedError('listPortfolioModels');
  },

  getEmployeeIdentity() {
    throw new NotImplementedError('getEmployeeIdentity');
  },

  getEmployeeProfile() {
    throw new NotImplementedError('getEmployeeProfile');
  },

  getPersonalPortfolio() {
    throw new NotImplementedError('getPersonalPortfolio');
  },

  listTransactions() {
    throw new NotImplementedError('listTransactions');
  },

  getTransactionEvidence() {
    throw new NotImplementedError('getTransactionEvidence');
  },

  getKycAssessment() {
    throw new NotImplementedError('getKycAssessment');
  },

  saveKycAssessment() {
    throw new NotImplementedError('saveKycAssessment');
  },

  getPersonalDetails() {
    throw new NotImplementedError('getPersonalDetails');
  },

  savePersonalDetails() {
    throw new NotImplementedError('savePersonalDetails');
  },

  getNotificationPreferences() {
    throw new NotImplementedError('getNotificationPreferences');
  },

  saveNotificationPreferences() {
    throw new NotImplementedError('saveNotificationPreferences');
  },

  getOrganization() {
    throw new NotImplementedError('getOrganization');
  },

  getOrganizationAumHistory() {
    throw new NotImplementedError('getOrganizationAumHistory');
  },

  listEmployees() {
    throw new NotImplementedError('listEmployees');
  },

  addEmployee() {
    throw new NotImplementedError('addEmployee');
  },

  importEmployees() {
    throw new NotImplementedError('importEmployees');
  },

  listInvestmentAccounts() {
    throw new NotImplementedError('listInvestmentAccounts');
  },

  listSecurities() {
    throw new NotImplementedError('listSecurities');
  },

  listTradeBatches() {
    throw new NotImplementedError('listTradeBatches');
  },

  submitTradeBatch() {
    throw new NotImplementedError('submitTradeBatch');
  },

  listAdviceRuns() {
    throw new NotImplementedError('listAdviceRuns');
  },

  saveAdviceRun() {
    throw new NotImplementedError('saveAdviceRun');
  },

  listOrganizations() {
    throw new NotImplementedError('listOrganizations');
  },

  addOrganization() {
    throw new NotImplementedError('addOrganization');
  },

  savePortfolioModel() {
    throw new NotImplementedError('savePortfolioModel');
  },

  listAuditEvents() {
    throw new NotImplementedError('listAuditEvents');
  },

  listImportResults() {
    throw new NotImplementedError('listImportResults');
  },
};
