# Sabrina Orlandi

Sito italiano statico realizzato con Astro, servito da un Cloudflare Worker con route `/api/*` per i moduli MailerLite. Il contenuto e le immagini provengono dal sito pubblico preesistente e sono conservati localmente. Le tre pagine informative ai percorsi `/products/*` conservano i contenuti originali senza carrello, checkout o vendita: per informazioni invitano a scrivere a `hello@sabrinaorlandi.it`.

- `npm run dev`: anteprima Astro delle pagine statiche.
- `npm run build`: genera `dist/`.
- `npx wrangler dev`: serve insieme il sito compilato e le API del Worker (prima eseguire `npm run build`; configurazione locale in `.dev.vars`).
- `npm run check`: diagnostica Astro e TypeScript.
- `npm test`: test isolati del Worker, senza richieste reali a MailerLite.
- `npm run types`: rigenera i tipi di Wrangler dopo una modifica di configurazione.
- `npm run deploy`: compila e pubblica con Wrangler.

Le istruzioni per credenziali, gruppi, dominio e collaudo dei moduli sono in [DEPLOY.md](./DEPLOY.md). La policy sulla privacy deve essere esaminata dal titolare prima del lancio.
