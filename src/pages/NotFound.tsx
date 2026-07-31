import { useSession } from '@/auth/RoleContext';
import { ROLE_HOME } from '@/auth/permissions';
import { ButtonLink } from '@/components/ui/Button';

export function NotFound() {
  const { role } = useSession();

  return (
    <div className="rounded-panel bg-surface px-6 py-16 text-center shadow-card">
      <p className="text-label uppercase tracking-wide text-muted">404</p>
      <h1 className="mt-2 text-h2 text-ink">找不到這個頁面</h1>
      <p className="mx-auto mt-2 max-w-md text-body text-muted">
        網址可能已變更或輸入有誤。請從導覽列重新選擇功能。
      </p>
      <div className="mt-6 flex justify-center">
        <ButtonLink to={role ? ROLE_HOME[role] : '/'}>返回首頁</ButtonLink>
      </div>
    </div>
  );
}
