import PublicFrame from '@/components/PublicFrame';
import Archive from '@/components/site/Archive';
import Head from '@/components/site/Head';

export const revalidate = 60;

export default function PortfolioPage() {
  return (
    <PublicFrame>
      <div id="v-portfolio">
        <Head
          n={22}
          y="27%"
          title="Moments from the journey"
          lead="Competitions, international milestones, medal ceremonies, belt tests, and community moments from the official Team Kabirians photo archive."
        />
        <Archive />
      </div>
    </PublicFrame>
  );
}
