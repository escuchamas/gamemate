import { Link } from "@/i18n/navigation";
import { ThumbsUp } from "lucide-react";
import { FAN_GENRES, FAN_DEV_STATUS, FAN_LOOKING_FOR, cld, isKey } from "@/lib/fangames";

export type FanGameCardData = {
  slug: string; title: string; tagline: string; coverUrl: string; kind: string; basedOn: string | null;
  genre: string; devStatus: string; lookingFor: string[]; totalVotes: number;
};

export function FanGameCard({ g }: { g: FanGameCardData }) {
  return (
    <Link href={`/juegos-fanmade/${g.slug}`} className="fan-card">
      <div className="fan-card-img">
        <img src={cld(g.coverUrl, "c_fill,w_640,h_360,f_auto,q_auto")} alt={`Portada de ${g.title}`} loading="lazy" width={640} height={360} />
        <span className="fan-card-kind">{g.kind === "FANGAME" ? `Fangame${g.basedOn ? ` · ${g.basedOn}` : ""}` : "Indie"}</span>
      </div>
      <div className="fan-card-body">
        <h3 className="fan-card-title">{g.title}</h3>
        <p className="fan-card-tag">{g.tagline}</p>
        <div className="fan-card-meta">
          <span>{isKey(FAN_GENRES, g.genre) ? FAN_GENRES[g.genre] : g.genre}</span>
          <span>{isKey(FAN_DEV_STATUS, g.devStatus) ? FAN_DEV_STATUS[g.devStatus] : ""}</span>
          <span className="ml-auto inline-flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" aria-hidden />{g.totalVotes}<span className="sr-only"> votos</span></span>
        </div>
        {g.lookingFor.length > 0 && (
          <p className="fan-card-looking">Busca: {g.lookingFor.filter((k) => isKey(FAN_LOOKING_FOR, k)).map((k) => FAN_LOOKING_FOR[k as keyof typeof FAN_LOOKING_FOR].toLowerCase()).join(", ")}</p>
        )}
      </div>
    </Link>
  );
}
