import type { ReactNode } from "react";

import { WarmLink } from "../warm-link";

/**
 * One card on the Experiments or the Simulations page, kept simple: its picture, its title and a line.
 * The whole card opens it (the title's link stretches over it); what is in `more` lies above that link.
 */
export function TopicCard({
  id,
  href,
  title,
  text,
  picture,
  more,
}: {
  id: string;
  href: string;
  title: string;
  text: string;
  picture: ReactNode;
  more?: ReactNode;
}) {
  const heading = `card-${id}`;
  return (
    <article aria-labelledby={heading} className="bt-card">
      <div className="bt-picture">{picture}</div>
      <div className="bt-say">
        <h3 id={heading}>
          <WarmLink href={href}>{title}</WarmLink>
        </h3>
        <p>{text}</p>
        {more}
      </div>
    </article>
  );
}
