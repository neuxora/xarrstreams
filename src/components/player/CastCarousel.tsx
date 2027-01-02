import Link from "@/components/ui/link";
import type { CastMember } from "@/types/media";

export function CastCarousel({ cast }: { cast: CastMember[] }) {
  return (
    <ul className="cs">
      {cast.slice(0, 12).map((actor) => (
        <li key={actor.id}>
          <Link
            href={`/person/${actor.id}`}
            aria-label={`View filmography of ${actor.name}`}
          >
            <span>
              {actor.profileUrl ? (
                <img src={actor.profileUrl} alt="" loading="lazy" />
              ) : (
                actor.name.charAt(0)
              )}
            </span>
            <b>{actor.name}</b>
            {actor.character && <small>{actor.character}</small>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
