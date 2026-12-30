import PublicFrame from '@/components/PublicFrame';
import LoginForm from '@/components/site/LoginForm';

export const revalidate = 60;

export default function Page() {
  return (
    <PublicFrame>
      <LoginForm />
    </PublicFrame>
  );
}
