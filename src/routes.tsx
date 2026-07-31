/**
 * Route map — 03_APP_STRUCTURE.md §Route guidance, matching the map in
 * docs/00_TASK0_AUDIT.md §7.
 *
 * Every route renders inside the real shell today so navigation, tabs, active
 * states, and guards are verifiable at the end of Task 1. Screen bodies are
 * placeholders that name the task that delivers them; they are replaced one
 * task at a time (L3 → Task 3, L2 → Task 4, L1 → Task 5).
 */

import { Navigate, Route, Routes } from 'react-router-dom';

import { HomeRedirect, RequireRole } from '@/auth/RouteGuard';
import { AppLayout } from '@/components/shell/AppLayout';
import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';
import { MyPlan } from '@/features/personal/MyPlan';
import { PortfolioOverview } from '@/features/personal/PortfolioOverview';
import { PortfolioPerformance } from '@/features/personal/PortfolioPerformance';
import { Transactions } from '@/features/personal/Transactions';
import { RetirementProjection } from '@/features/personal/RetirementProjection';
import { Withdrawal } from '@/features/personal/Withdrawal';
import { Preparation } from '@/features/personal/Preparation';
import {
  ProfileDetails,
  ProfileKyc,
  ProfileNotifications,
  ProfileSecurity,
} from '@/features/personal/Profile';
import { Overview as L2Overview } from '@/features/company/Overview';
import { People } from '@/features/company/People';
import { PeopleImports } from '@/features/company/PeopleImports';
import { EvpDashboard } from '@/features/company/EvpDashboard';
import { PortfolioModels } from '@/features/company/PortfolioModels';
import { Advice } from '@/features/company/Advice';
import { TradeEntry } from '@/features/company/TradeEntry';
import { TradeHistory } from '@/features/company/TradeHistory';
import { Simulation as L2Simulation } from '@/features/company/Simulation';
import { L1Overview } from '@/features/l1/Overview';
import {
  OrganizationAccounts,
  OrganizationDetail,
  OrganizationEmployees,
  OrganizationList,
} from '@/features/l1/Organizations';
import { L1Advice, PortfolioComparison, PortfolioLibrary } from '@/features/l1/Portfolios';
import { PortfolioModelEditor } from '@/features/l1/PortfolioModelEditor';
import { ImportHistory, L1TradeEntry, L1TradeHistory } from '@/features/l1/Operations';
import { L1Simulation } from '@/features/l1/Simulation';
import { SystemAudit, SystemMonitoring, SystemNotifications, SystemSettings } from '@/features/l1/System';
import { NotFound } from '@/pages/NotFound';
import { SignIn } from '@/pages/SignIn';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<SignIn />} />
      <Route path="/home" element={<HomeRedirect />} />
      {/* Full-screen flow: deliberately outside AppLayout so no application
          navigation is reachable during onboarding (05_ONBOARDING.md). */}
      <Route path="/onboarding" element={<OnboardingFlow />} />
      <Route path="/onboarding/:stepId" element={<OnboardingFlow />} />

      {/* ---------------------------------------------------------- L1 */}
      <Route
        path="/l1"
        element={
          <RequireRole role="L1">
            <AppLayout />
          </RequireRole>
        }
      >
        <Route path="overview" element={<L1Overview />} />
        <Route path="organizations" element={<OrganizationList />} />
        <Route path="organizations/employees" element={<OrganizationEmployees />} />
        <Route path="organizations/accounts" element={<OrganizationAccounts />} />
        <Route path="organizations/:organizationId" element={<OrganizationDetail />} />
        <Route path="portfolios" element={<PortfolioLibrary />} />
        <Route path="portfolios/advice" element={<L1Advice />} />
        <Route path="portfolios/comparison" element={<PortfolioComparison />} />
        <Route path="portfolios/models/:modelId" element={<PortfolioModelEditor />} />
        <Route path="operations/trades" element={<L1TradeHistory />} />
        <Route path="operations/trades/new" element={<L1TradeEntry />} />
        <Route path="operations/imports" element={<ImportHistory />} />
        <Route path="simulation" element={<L1Simulation />} />
        <Route path="system" element={<SystemMonitoring />} />
        <Route path="system/notifications" element={<SystemNotifications />} />
        <Route path="system/settings" element={<SystemSettings />} />
        <Route path="system/audit" element={<SystemAudit />} />
      </Route>

      {/* ---------------------------------------------------------- L2 */}
      <Route
        path="/l2"
        element={
          <RequireRole role="L2">
            <AppLayout />
          </RequireRole>
        }
      >
        <Route path="overview" element={<L2Overview />} />
        <Route path="people" element={<People />} />
        <Route path="people/imports" element={<PeopleImports />} />
        {/* Employee detail is a drawer on the list, not a separate page — redirect so a
            direct link still lands somewhere useful instead of 404ing. */}
        <Route path="people/:employeeId" element={<Navigate to="/l2/people" replace />} />
        <Route path="plan/evp" element={<EvpDashboard />} />
        <Route path="plan/models" element={<PortfolioModels />} />
        <Route path="plan/advice" element={<Advice />} />
        <Route path="operations/trades" element={<TradeHistory />} />
        <Route path="operations/trades/new" element={<TradeEntry />} />
        <Route path="simulation" element={<L2Simulation />} />
      </Route>

      {/* ---------------------------------------------------------- L3 */}
      <Route
        path="/l3"
        element={
          <RequireRole role="L3">
            <AppLayout />
          </RequireRole>
        }
      >
        <Route path="plan" element={<MyPlan />} />
        <Route path="portfolio" element={<PortfolioOverview />} />
        <Route path="portfolio/performance" element={<PortfolioPerformance />} />
        <Route path="portfolio/transactions" element={<Transactions />} />
        <Route path="planning/retirement" element={<RetirementProjection />} />
        <Route path="planning/withdrawal" element={<Withdrawal />} />
        <Route path="planning/progress" element={<Preparation />} />
        <Route path="profile" element={<ProfileDetails />} />
        <Route path="profile/kyc" element={<ProfileKyc />} />
        <Route path="profile/security" element={<ProfileSecurity />} />
        <Route path="profile/notifications" element={<ProfileNotifications />} />
      </Route>

      <Route
        path="*"
        element={
          <AppLayout>
            <NotFound />
          </AppLayout>
        }
      />
    </Routes>
  );
}
