import PublicFrame from '@/components/PublicFrame';
import ForgotPasswordForm from '@/components/site/ForgotPasswordForm';

export const revalidate = 60;

export default function Page() {
  return (
    <PublicFrame>
      <ForgotPasswordForm />
    </PublicFrame>
  );
}
