import type { ReactNode } from "react";

/** The first screen of a game: what it is, the ways in, and its picture beside them. */
export function EntryHero({
  kicker,
  title,
  intro,
  children,
  note,
  art,
}: {
  kicker: string;
  title: string;
  intro: string;
  /** The buttons, links and (for now) inline fields under the introduction. */
  children: ReactNode;
  /** A last quiet line under the actions. */
  note?: ReactNode;
  art: ReactNode;
}) {
  return (
    <section className="ui-entry">
      <div className="ui-entry-copy">
        <p className="ui-entry-kicker">{kicker}</p>
        <h1>{title}</h1>
        <p className="ui-entry-intro">{intro}</p>
        <div className="ui-entry-actions">{children}</div>
        {note && <p className="ui-entry-note">{note}</p>}
      </div>
      <div className="ui-entry-art">{art}</div>
    </section>
  );
}

/** A row that leads to a tutorial or a gallery: an icon, a title and one line about it. */
export function EntryLink({
  icon,
  title,
  note,
  onClick,
  href,
}: {
  icon: ReactNode;
  title: string;
  note: string;
  onClick?: () => void;
  href?: string;
}) {
  const body = (
    <>
      {icon}
      <span>
        {title}
        <small>{note}</small>
      </span>
    </>
  );
  return href ? (
    <a className="ui-entry-link" href={href}>
      {body}
    </a>
  ) : (
    <button className="ui-entry-link" onClick={onClick}>
      {body}
    </button>
  );
}

/** The quiet line at the bottom of an entry page. */
export function PageFooter({ children }: { children: ReactNode }) {
  return <footer className="ui-footer">{children}</footer>;
}
