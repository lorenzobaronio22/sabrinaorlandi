import { validate } from './validation';
import { newsletter } from './handlers/newsletter';
import { challenge } from './handlers/challenge';
import type { Env } from './mailerlite';

const headers={ 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' };
// Pagine tenute fuori dal sito: restano nel codice, ma non vengono più servite.
// Per riattivarne una, toglila qui, dal filtro in astro.config.mjs e rimetti il link nel menu.
const hidden=new Set(['/pages/experience-buffet','/pages/i-miei-buffet']);
function result(message: string,status: number,html: boolean): Response {
  if (!html) return new Response(JSON.stringify({message}),{status,headers});
  const safe=message.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
  return new Response(`<!doctype html><html lang="it"><meta charset="utf-8"><title>Iscrizione</title><main><p>${safe}</p><a href="/">Torna alla pagina iniziale</a></main></html>`,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}
export default {
  async fetch(request: Request,env: Env): Promise<Response> {
    const path=new URL(request.url).pathname;
    if (hidden.has(path.replace(/\.html$/,'').replace(/\/$/,''))) return new Response('Pagina non disponibile.',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (path!=='/api/newsletter' && path!=='/api/challenge') return result('Pagina non trovata.',404,false);
    if (request.method!=='POST') return new Response(JSON.stringify({message:'Metodo non consentito.'}),{status:405,headers:{...headers,Allow:'POST'}});
    const html=request.headers.get('Content-Type')?.split(';')[0].trim()==='application/x-www-form-urlencoded';
    // Browser POSTs include Origin; HTML forms from clients that omit it can still be checked via Referer.
    const origin=request.headers.get('Origin') ?? (html ? (()=>{try{return new URL(request.headers.get('Referer') ?? '').origin;}catch{return null;}})() : null);
    if (origin!==env.SITE_ORIGIN) return result('Richiesta non consentita.',403,html);
    const contentType=request.headers.get('Content-Type')?.split(';')[0].trim();
    if (contentType!=='application/json' && !html) return result('Dati non validi. Controlla i campi e riprova.',400,false);
    if (Number(request.headers.get('Content-Length'))>8192) return result('Dati non validi. Controlla i campi e riprova.',400,html);
    let input: unknown;
    try {
      const text=await request.text();
      if (text.length>8192) return result('Dati non validi. Controlla i campi e riprova.',400,html);
      if (html) {
        const form=new URLSearchParams(text);
        input={email:form.get('email'),name:form.get('name'),surname:form.get('surname'),website:form.get('website')??'',...(path==='/api/newsletter'?{interest:form.getAll('interest'),consent:form.get('consent')}:{} )};
      } else input=JSON.parse(text);
    } catch { return result('Dati non validi. Controlla i campi e riprova.',400,html); }
    const kind=path==='/api/newsletter'?'newsletter':'challenge';
    const data=validate(input,kind);
    if (!data) return result('Dati non validi. Controlla i campi e riprova.',400,html);
    if (data.website.trim()) return result('Richiesta non consentita.',400,html);
    try {
      const outcome=await (kind==='newsletter'? newsletter(data,env):challenge(data,env));
      return result(outcome==='existing'?'La tua iscrizione è stata aggiornata.':'Iscrizione completata. Controlla la tua email.',200,html);
    } catch { return result('Non è stato possibile completare l’iscrizione. Riprova più tardi.',502,html); }
  }
} satisfies ExportedHandler<Env>;
