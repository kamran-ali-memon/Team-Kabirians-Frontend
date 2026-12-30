import PublicFrame from '@/components/PublicFrame';
import RegisterForm from '@/components/site/RegisterForm';

export const revalidate = 60;

export default function Page() {
  return (
    <PublicFrame>
      <RegisterForm />
    </PublicFrame>
  );
}
