import PublicFrame from '@/components/PublicFrame';

type Section = { heading: string; body: React.ReactNode };

export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: Section[];
}) {
  return (
    <PublicFrame>
      <div className="band blue">
        <div className="in">
          <h1>{title}</h1>
          <p className="lead" style={{ marginTop: 18 }}>
            Last updated: {updated}
          </p>
        </div>
      </div>
      <div className="band white">
        <div className="in">
          <article className="legal">
            <p className="lead">{intro}</p>
            {sections.map((s) => (
              <section key={s.heading}>
                <h2>{s.heading}</h2>
                {s.body}
              </section>
            ))}
          </article>
        </div>
      </div>
    </PublicFrame>
  );
}
