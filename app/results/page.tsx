import PublicFrame from '@/components/PublicFrame';
import Head from '@/components/site/Head';
import Medals from '@/components/site/Medals';
import Podium from '@/components/site/Podium';

export const revalidate = 60;

export default function ResultsPage() {
  return (
    <PublicFrame>
      <div id="v-results">
        <Head
          n={51}
          y="22%"
          title="Results and achievements"
          lead="Published standings, and the athletes who have represented Team Kabirians."
        />
        <Podium />
        <section className="band dark">
          <div className="in">
            <div className="top">
              <h2>Titles our athletes already hold</h2>
            </div>
            <Medals />
          </div>
        </section>
      </div>
    </PublicFrame>
  );
}
