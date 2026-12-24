import de from "../../messages/de.json";
import es from "../../messages/es.json";
import fr from "../../messages/fr.json";
import it from "../../messages/it.json";
import nl from "../../messages/nl.json";
import pl from "../../messages/pl.json";
import type { Locale } from "./config";
import type { Catalogue } from "./translate";

export const catalogues: Record<Locale, Catalogue> = { en: {}, nl, fr, de, es, it, pl };
