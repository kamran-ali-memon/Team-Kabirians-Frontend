import PublicFrame from '@/components/PublicFrame';
import Head from '@/components/site/Head';
import TeamCircle from '@/components/site/TeamCircle';

export const revalidate = 60;

const FACTS = [
  ['1995', 'Founded in Kabirwala'],
  ['1000+', 'Athletes mentored'],
  ['50+', 'Championship medals'],
  ['100%', 'Certified with TLP Pakistan'],
];

export default function TeamPage() {
  return (
    <PublicFrame>
      <div id="v-team">
        <Head
          n={13}
          y="27%"
          title="Meet Team Kabirians"
          lead="Get to know the founder, master, coaches, trainers, and athletes who guide our martial arts community to character excellence and podium success."
        />
        <div className="band dark bare">
          <TeamCircle filters />
          <div className="in">
            <ul className="facts">
              {FACTS.map(([figure, text]) => (
                <li key={text}>
                  <b>{figure}</b>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </PublicFrame>
  );
}
