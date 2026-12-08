import type { Submission } from './validation';

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  MAILERLITE_API_KEY: string;
  SITE_ORIGIN: string;
  MAILERLITE_GROUP_NEWSLETTER: string;
  MAILERLITE_GROUP_CHALLENGE: string;
  MAILERLITE_INTEREST_FIELD_KEY: string;
}

// Un solo gruppo per iscrizione: la provenienza (newsletter o challenge).
// Gli interessi selezionati non creano gruppi: vengono salvati nel campo personalizzato.
export async function subscribe(data: Submission, env: Env, kind: 'newsletter'|'challenge'): Promise<'created'|'existing'> {
  const group=kind==='newsletter'?env.MAILERLITE_GROUP_NEWSLETTER:env.MAILERLITE_GROUP_CHALLENGE;
  const field=env.MAILERLITE_INTEREST_FIELD_KEY;
  const configured=group && !group.startsWith('REPLACE_WITH_');
  if (!env.MAILERLITE_API_KEY || !configured || (kind==='newsletter' && (!field || field.startsWith('REPLACE_WITH_')))) throw new Error('Configurazione non disponibile');
  const interests=kind==='newsletter' && data.interest.length ? {[field]:data.interest.join(', ')} : {};
  const response=await fetch('https://connect.mailerlite.com/api/subscribers',{
    method:'POST',headers:{Authorization:`Bearer ${env.MAILERLITE_API_KEY}`,'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({email:data.email,fields:{name:data.name,last_name:data.surname,...interests},groups:[group]}),
  });
  if (response.status===201) return 'created';
  if (response.status===200) return 'existing';
  throw new Error('Iscrizione non riuscita');
}
