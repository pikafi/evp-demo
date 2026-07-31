/**
 * Onboarding orchestrator.
 *
 * Owns step resolution, validation, save-and-resume, skip, demo data, and
 * completion routing. The step bodies stay presentational.
 *
 * Resume behaviour (05_ONBOARDING.md §Shared: "Save-and-resume after every
 * step"): progress is persisted through the adapter after every advance, and
 * the step id lives in the URL so a refresh lands on the same screen. A step id
 * beyond the furthest saved step is clamped back, so a pasted deep link cannot
 * skip validation.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ROLE_HOME } from '@/auth/permissions';
import { ErrorState, InlineAlert, LoadingSkeleton } from '@/components/feedback/states';
import { OnboardingShell } from '@/features/onboarding/OnboardingShell';
import { L1Steps } from '@/features/onboarding/L1Steps';
import { L2Steps } from '@/features/onboarding/L2Steps';
import { L3Steps } from '@/features/onboarding/L3Steps';
import {
  COMPLETION_CTA,
  ONBOARDING_STEPS,
  defaultData,
  demoData,
  hydrateData,
  validateStep,
} from '@/domain/onboarding';
import type {
  FieldErrors,
  L1OnboardingData,
  L2OnboardingData,
  L3OnboardingData,
  OnboardingData,
} from '@/domain/onboarding';
import { useAsync } from '@/hooks/useAsync';
import type { OnboardingProgress, PortfolioModel } from '@/domain/types';

interface LoadedState {
  progress: OnboardingProgress;
  models: PortfolioModel[];
}

export function OnboardingFlow() {
  const { role, user, adapter, status, setOnboardingStatus } = useSession();
  const navigate = useNavigate();
  const { stepId } = useParams<{ stepId: string }>();

  const loaded = useAsync<LoadedState | null>(async () => {
    if (!role) return null;

    const [stored, models] = await Promise.all([
      adapter.getOnboardingProgress(role),
      adapter.listPortfolioModels(),
    ]);

    let data = hydrateData(role, stored?.data ?? defaultData(role));

    // L3 identity is employer-supplied and read-only, so it is always refreshed
    // from the adapter rather than trusted from stored progress.
    if (role === 'L3' && user?.employeeId) {
      const identity = await adapter.getEmployeeIdentity(user.employeeId);
      data = { ...(data as L3OnboardingData), identity } satisfies L3OnboardingData;
    }

    const progress: OnboardingProgress = {
      role,
      currentStep: stored?.currentStep ?? 0,
      completedSteps: stored?.completedSteps ?? [],
      data: data as unknown as Record<string, unknown>,
      usedDemoData: stored?.usedDemoData ?? false,
      ...(stored?.completedAt ? { completedAt: stored.completedAt } : {}),
    };

    return { progress, models };
  }, [adapter, role, user?.employeeId]);

  const [data, setData] = useState<OnboardingData | null>(null);
  const [furthestStep, setFurthestStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [usedDemoData, setUsedDemoData] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<Error | null>(null);

  useEffect(() => {
    if (!loaded.data) return;
    setData(loaded.data.progress.data as unknown as OnboardingData);
    setFurthestStep(loaded.data.progress.currentStep);
    setCompletedSteps(loaded.data.progress.completedSteps);
    setUsedDemoData(loaded.data.progress.usedDemoData);
  }, [loaded.data]);

  const steps = role ? ONBOARDING_STEPS[role] : [];
  const requestedIndex = steps.findIndex((step) => step.id === stepId);
  const targetIndex = Math.min(requestedIndex, furthestStep);

  const persist = useCallback(
    async (next: {
      data: OnboardingData;
      currentStep: number;
      completedSteps: number[];
      usedDemoData: boolean;
    }) => {
      if (!role) return;
      await adapter.saveOnboardingProgress({
        role,
        currentStep: next.currentStep,
        completedSteps: next.completedSteps,
        data: next.data as unknown as Record<string, unknown>,
        usedDemoData: next.usedDemoData,
      });
    },
    [adapter, role],
  );

  const goToStep = useCallback(
    (index: number) => {
      if (!role) return;
      navigate(`/onboarding/${steps[index].id}`);
    },
    [navigate, role, steps],
  );

  const advance = useCallback(
    async (fromIndex: number, currentData: OnboardingData, markComplete: boolean) => {
      if (!role) return;
      setBusy(true);
      setSaveError(null);

      const nextCompleted = markComplete
        ? Array.from(new Set([...completedSteps, fromIndex]))
        : completedSteps.filter((index) => index !== fromIndex);
      const nextStep = Math.max(furthestStep, fromIndex + 1);

      try {
        await persist({
          data: currentData,
          currentStep: nextStep,
          completedSteps: nextCompleted,
          usedDemoData,
        });
        setCompletedSteps(nextCompleted);
        setFurthestStep(nextStep);
        goToStep(fromIndex + 1);
      } catch (cause) {
        setSaveError(cause instanceof Error ? cause : new Error(String(cause)));
      } finally {
        setBusy(false);
      }
    },
    [completedSteps, furthestStep, goToStep, persist, role, usedDemoData],
  );

  const finish = useCallback(
    async (currentData: OnboardingData) => {
      if (!role) return;
      setBusy(true);
      setSaveError(null);
      try {
        await persist({
          data: currentData,
          currentStep: steps.length - 1,
          completedSteps: steps.map((_, index) => index),
          usedDemoData,
        });
        await adapter.completeOnboarding(role);
        setOnboardingStatus('complete');
        navigate(ROLE_HOME[role], { replace: true });
      } catch (cause) {
        setSaveError(cause instanceof Error ? cause : new Error(String(cause)));
        setBusy(false);
      }
    },
    [adapter, navigate, persist, role, setOnboardingStatus, steps, usedDemoData],
  );

  const stepBody = useMemo(() => {
    if (!role || !data || !loaded.data) return null;
    const shared = {
      stepId: steps[targetIndex]?.id ?? steps[0].id,
      errors,
      models: loaded.data.models,
    };

    if (role === 'L1')
      return <L1Steps {...shared} data={data as L1OnboardingData} onChange={setData} />;
    if (role === 'L2')
      return <L2Steps {...shared} data={data as L2OnboardingData} onChange={setData} />;
    return <L3Steps {...shared} data={data as L3OnboardingData} onChange={setData} />;
  }, [data, errors, loaded.data, role, steps, targetIndex]);

  if (status === 'idle' || !role) return <Navigate to="/" replace />;

  if (loaded.status === 'loading' || !data) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-20">
        <LoadingSkeleton rows={6} label="載入引導設定" />
      </div>
    );
  }

  if (loaded.status === 'error') {
    return (
      <div className="mx-auto max-w-4xl px-6 py-20">
        <ErrorState
          title="無法載入引導設定"
          description="請重新整理頁面再試一次。"
          error={loaded.error}
          onRetry={loaded.reload}
        />
      </div>
    );
  }

  // No step in the URL, an unknown step, or a step beyond the saved progress:
  // send the user to where they actually left off.
  if (requestedIndex === -1 || requestedIndex > furthestStep) {
    return <Navigate to={`/onboarding/${steps[Math.min(furthestStep, steps.length - 1)].id}`} replace />;
  }

  const step = steps[targetIndex];
  const isLast = targetIndex === steps.length - 1;

  const handleNext = () => {
    const found = validateStep(role, step.id, data);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Keep the user's input and move focus to the first problem.
      document.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }
    if (isLast) void finish(data);
    else void advance(targetIndex, data, true);
  };

  const handleSkip = () => {
    setErrors({});
    let next = data;
    // Record the deliberate choice so the review step can distinguish
    // "skipped on purpose" from "not reached yet".
    if (step.id === 'employees' && (role === 'L1' || role === 'L2')) {
      const typed = data as L1OnboardingData | L2OnboardingData;
      next = { ...typed, employees: { ...typed.employees, skipped: true } } as OnboardingData;
      setData(next);
    }
    void advance(targetIndex, next, false);
  };

  const handleBack = () => {
    setErrors({});
    if (targetIndex > 0) goToStep(targetIndex - 1);
  };

  const handleDemoData = () => {
    if (!role) return;
    const demo = demoData(role);
    // L3 identity stays employer-supplied even in demo mode.
    const next =
      role === 'L3'
        ? ({ ...(demo as L3OnboardingData), identity: (data as L3OnboardingData).identity } satisfies L3OnboardingData)
        : demo;
    setData(next);
    setUsedDemoData(true);
    setErrors({});
  };

  return (
    <OnboardingShell
      steps={steps}
      currentIndex={targetIndex}
      onBack={handleBack}
      onNext={handleNext}
      onSkip={handleSkip}
      nextLabel={isLast ? COMPLETION_CTA[role] : '下一步'}
      busy={busy}
      onFillDemoData={handleDemoData}
    >
      {usedDemoData ? (
        <InlineAlert tone="info">
          目前已填入示範資料，供簡報演示使用。您可以直接修改任一欄位。
        </InlineAlert>
      ) : null}

      {saveError ? (
        <InlineAlert tone="error" title="進度儲存失敗">
          {saveError.message}
        </InlineAlert>
      ) : null}

      {stepBody}
    </OnboardingShell>
  );
}
