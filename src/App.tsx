import { HashRouter } from 'react-router-dom';

import { RoleProvider } from '@/auth/RoleContext';
import { TourProvider } from '@/features/tour/TourProvider';
import { AssistantProvider } from '@/features/assistant/AssistantProvider';
import { AppRoutes } from '@/routes';

/**
 * `HashRouter`, not `BrowserRouter` — this build is deployed to GitHub Pages.
 *
 * Pages is a static file host with no rewrite rules: a request for
 * `/l3/plan` looks for a file at that path, finds none, and returns 404. That
 * breaks every shared deep link and every refresh away from the root, which
 * for a demo that gets passed around as a URL is the failure that matters.
 *
 * The alternative — the `404.html` redirect trick — keeps prettier URLs but
 * costs a full round trip and a visible flash on first load. For a
 * presentation build, "never breaks" beats "prettier address bar".
 *
 * Nothing else changes: client-side navigation, `useSearchParams` (the EVP
 * calculator's `?view=`), the guided tour's route steps and the assistant's
 * route actions all behave identically. Reverting is a one-line import swap.
 */
export function App() {
  return (
    <HashRouter>
      {/* RoleProvider sits inside the router because shell menus navigate on
          sign-in and sign-out. */}
      <RoleProvider>
        {/* TourProvider is inside the router (it navigates between steps) and
            outside the routes (it must survive the navigations it causes).
            The overlay itself is rendered by AppLayout, so the tour cannot
            appear over the sign-in or onboarding screens. */}
        <TourProvider>
          {/* Assistant sits inside TourProvider because an answer can offer
              「開啟功能導覽」; it publishes no routes of its own. */}
          <AssistantProvider>
            <AppRoutes />
          </AssistantProvider>
        </TourProvider>
      </RoleProvider>
    </HashRouter>
  );
}
