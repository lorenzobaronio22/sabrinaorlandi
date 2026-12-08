import { beforeEach, describe, expect, it, vi } from 'vitest';
import handler from './index';
import type { Env } from './mailerlite';
const fetchMock=vi.fn();
const env: Env={
 ASSETS:{fetch:vi.fn(async()=>new Response('static'))},MAILERLITE_API_KEY:'test-token',SITE_ORIGIN:'https://sabrinaorlandi.it',
 MAILERLITE_GROUP_NEWSLETTER:'100',MAILERLITE_GROUP_CHALLENGE:'200',MAILERLITE_INTEREST_FIELD_KEY:'provenienza_contatto',
};
const base={email:' User@Example.it ',name:' Mario ',surname:' Rossi ',website:''};
const newsletter={...base,interest:['Mindful Eating','Food Stylist'],consent:true};
const challenge={...base};
function send(path='/api/newsletter',body:unknown=newsletter,options:{method?:string;origin?:string;type?:string}={}) {
 return handler.fetch(new Request(`https://sabrinaorlandi.it${path}`,{method:options.method??'POST',headers:{Origin:options.origin??env.SITE_ORIGIN,'Content-Type':options.type??'application/json'},body:options.method==='GET'?undefined:typeof body==='string'?body:JSON.stringify(body)}),env);
}
beforeEach(()=>{vi.stubGlobal('fetch',fetchMock);fetchMock.mockReset().mockResolvedValue(new Response('{}',{status:201}));});
describe('iscrizione MailerLite',()=>{
 it.each([['newsletter',newsletter,'100'],['challenge',challenge,'200']] as const)('invia %s con gruppo e campi corretti',async(kind,body,group)=>{
  const response=await send(`/api/${kind}`,body);expect(response.status).toBe(200);
  expect((await response.json() as {message:string}).message).toMatch(/Iscrizione completata/);
  expect(fetchMock).toHaveBeenCalledOnce();
  const [url,init]=fetchMock.mock.calls[0] as [string,RequestInit];
  expect(url).toBe('https://connect.mailerlite.com/api/subscribers');expect(init.method).toBe('POST');
  expect(init.headers).toMatchObject({Authorization:'Bearer test-token','Content-Type':'application/json',Accept:'application/json'});
  expect(JSON.parse(init.body as string)).toEqual({email:'user@example.it',fields:{name:'Mario',last_name:'Rossi',...(kind==='newsletter'?{provenienza_contatto:'Mindful Eating, Food Stylist'}:{})},groups:[group]});
 });
 it('tratta un iscritto già presente come successo',async()=>{fetchMock.mockResolvedValue(new Response('{}',{status:200}));expect((await send()).status).toBe(200);expect((await (await send()).json() as {message:string}).message).toContain('aggiornata');});
 it('scrive tutti gli interessi nel campo senza creare gruppi per interesse',async()=>{await send('/api/newsletter',{...newsletter,interest:['Mindful Eating','Food Stylist','Cucina Naturale']});const body=JSON.parse(fetchMock.mock.calls[0][1].body);expect(body.groups).toEqual(['100']);expect(body.fields.provenienza_contatto).toBe('Mindful Eating, Food Stylist, Cucina Naturale');});
 it('non invia il campo interessi quando non ne è selezionato nessuno',async()=>{await send('/api/newsletter',{...newsletter,interest:[]});const body=JSON.parse(fetchMock.mock.calls[0][1].body);expect(body.groups).toEqual(['100']);expect(body.fields).toEqual({name:'Mario',last_name:'Rossi'});});
 it.each([400,401,422,429,500,503])('maschera l’errore upstream %i',async(status)=>{fetchMock.mockResolvedValue(new Response('API_KEY or internal stack',{status}));const response=await send();expect(response.status).toBe(502);expect(JSON.stringify(await response.json())).not.toMatch(/API_KEY|stack/);});
 it('maschera gli errori di rete',async()=>{fetchMock.mockRejectedValue(new Error('secret-key!'));const response=await send();expect(response.status).toBe(502);expect(JSON.stringify(await response.json())).not.toContain('secret-key');});
});
describe('validazione e instradamento',()=>{
 it.each([
  ['email mancante',{...newsletter,email:''}],['email non valida',{...newsletter,email:'wrong'}],['email troppo lunga',{...newsletter,email:'x'.repeat(250)+'@x.it'}],
  ['nome mancante',{...newsletter,name:''}],['nome troppo lungo',{...newsletter,name:'a'.repeat(101)}],['nome con markup',{...newsletter,name:'<script>'}],
  ['cognome mancante',{...newsletter,surname:''}],['cognome troppo lungo',{...newsletter,surname:'a'.repeat(101)}],
  ['interessi non validi',{...newsletter,interest:['Altro']}],['interessi duplicati',{...newsletter,interest:['Mindful Eating','Mindful Eating']}],
  ['interessi non array',{...newsletter,interest:'Mindful Eating'}],['interessi oltre il limite',{...newsletter,interest:Array(5).fill('Mindful Eating')}],
  ['consenso mancante',{...newsletter,consent:false}],['consenso assente',{...newsletter,consent:undefined}],['honeypot',{...newsletter,website:'spam'}],['honeypot enorme',{...newsletter,website:'x'.repeat(501)}],
  ['corpo nullo',null],['corpo array',[]],
 ] as const)('rifiuta %s',async(_,body)=>{expect((await send('/api/newsletter',body)).status).toBe(400);expect(fetchMock).not.toHaveBeenCalled();});
 it('rifiuta un campo non ammesso nella challenge',async()=>{expect((await send('/api/challenge',{...challenge,interest:['Mindful Eating']})).status).toBe(400);});
 it('rifiuta origin errato o assente',async()=>{expect((await send('/api/newsletter',newsletter,{origin:'https://evil.example'})).status).toBe(403);expect(fetchMock).not.toHaveBeenCalled();const response=await handler.fetch(new Request('https://sabrinaorlandi.it/api/newsletter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(newsletter)}),env);expect(response.status).toBe(403);});
 it('rifiuta un metodo sbagliato con Allow',async()=>{const response=await send('/api/newsletter',newsletter,{method:'GET'});expect(response.status).toBe(405);expect(response.headers.get('Allow')).toBe('POST');});
 it('rifiuta JSON malformato',async()=>{expect((await send('/api/newsletter','{"email":')).status).toBe(400);});
 it('rifiuta una route sconosciuta',async()=>{expect((await send('/api/other')).status).toBe(404);});
 it('passa i percorsi statici ad ASSETS',async()=>{const response=await handler.fetch(new Request('https://sabrinaorlandi.it/pages/contatto'),env);expect(await response.text()).toBe('static');});
 it.each(['/pages/experience-buffet','/pages/experience-buffet/','/pages/experience-buffet.html','/pages/i-miei-buffet','/pages/i-miei-buffet.html'])('risponde 404 a %s senza passarlo ad ASSETS',async(path)=>{const assets=vi.mocked(env.ASSETS.fetch);assets.mockClear();const response=await handler.fetch(new Request(`https://sabrinaorlandi.it${path}`),env);expect(response.status).toBe(404);expect(assets).not.toHaveBeenCalled();});
 it('non blocca percorsi che iniziano come una pagina nascosta',async()=>{const response=await handler.fetch(new Request('https://sabrinaorlandi.it/pages/i-miei-buffet-2'),env);expect(await response.text()).toBe('static');});
 it('accetta invio HTML senza JavaScript',async()=>{const body=new URLSearchParams({email:'user@example.it',name:'Mario',surname:'Rossi',website:'',consent:'true',interest:'Mindful Eating'}).toString();const response=await send('/api/newsletter',body,{type:'application/x-www-form-urlencoded'});expect(response.status).toBe(200);expect(response.headers.get('Content-Type')).toContain('text/html');expect(fetchMock).toHaveBeenCalledOnce();});
 it('accetta invio HTML con Referer della stessa origine quando manca Origin',async()=>{const body=new URLSearchParams({email:'user@example.it',name:'Mario',surname:'Rossi',website:''});const request=new Request('https://sabrinaorlandi.it/api/challenge',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Referer':'https://sabrinaorlandi.it/pages/cucina-e-consapevolezza-la-challenge'},body});expect((await handler.fetch(request,env)).status).toBe(200);});
});
