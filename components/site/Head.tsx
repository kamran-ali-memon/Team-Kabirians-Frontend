import Pic from './Pic';

/** Opening band of an inside page: the photograph fills it. */
export default function Head({
  title,
  lead,
  n,
  y,
  children,
}: {
  title: string;
  lead: string;
  n: number;
  y?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="band blue head">
      <div className="in two">
        <div className="t">
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
          {children && <div className="row">{children}</div>}
        </div>
        <div className="slab">
          {/* inside <picture>, React does not preload it for every page that is linked here */}
          <picture>
            <Pic n={n} eager fetchPriority="high" style={y ? ({ '--y': y } as React.CSSProperties) : undefined} />
          </picture>
        </div>
      </div>
    </div>
  );
}
