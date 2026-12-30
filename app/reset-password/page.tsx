import PublicFrame from '@/components/PublicFrame';
import ResetPasswordForm from '@/components/site/ResetPasswordForm';

export const revalidate = 60;

export default function Page() {
  return (
    <PublicFrame>
      <ResetPasswordForm />
    </PublicFrame>
  );
}
