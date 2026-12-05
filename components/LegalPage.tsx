import PublicFrame from '@/components/PublicFrame';

type Section = { heading: string; body: React.ReactNode };

export default function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: Section[] }) {
  return (
    <PublicFrame>
      <section className="bg-[#111214] text-white">
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-red-200">Team Kabirians Taekwondo</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-3 text-sm text-white/75">Last updated: {updated}</p>
        </div>
      </section>
      <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8 text-[15px] leading-7 text-slate-700">
        <p className="text-base text-slate-800">{intro}</p>
        {sections.map((s) => (
          <section key={s.heading} className="mt-9">
            <h2 className="text-xl font-black text-slate-900">{s.heading}</h2>
            <div className="mt-3 space-y-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1.5">{s.body}</div>
          </section>
        ))}
      </article>
    </PublicFrame>
  );
}
