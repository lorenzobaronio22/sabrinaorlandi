import type { Submission } from './validation';

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  MAILERLITE_API_KEY: string;
  SITE_ORIGIN: string;
  MAILERLITE_GROUP_NEWSLETTER: string;
  MAILERLITE_GROUP_CHALLENGE: string;
  MAILERLITE_GROUP_MINDFUL_EATING: string;
  MAILERLITE_GROUP_EXPERIENCE_BUFFET: string;
  MAILERLITE_GROUP_FOOD_STYLIST: string;
  MAILERLITE_GROUP_CUCINA_NATURALE: string;
  MAILERLITE_INTEREST_FIELD_KEY: string;
}
const groupName = {
  'Mindful Eating': 'MAILERLITE_GROUP_MINDFUL_EATING',
  'Experience Buffet': 'MAILERLITE_GROUP_EXPERIENCE_BUFFET',
  'Food Stylist': 'MAILERLITE_GROUP_FOOD_STYLIST',
  'Cucina Naturale': 'MAILERLITE_GROUP_CUCINA_NATURALE',
} as const;

export async function subscribe(data: Submission, env: Env, kind: 'newsletter'|'challenge'): Promise<'created'|'existing'> {
  const groups=[kind==='newsletter'?env.MAILERLITE_GROUP_NEWSLETTER:env.MAILERLITE_GROUP_CHALLENGE,...data.interest.map(interest => env[groupName[interest]])];
  if (!env.MAILERLITE_API_KEY || groups.some(id=> !id || id.startsWith('REPLACE_WITH_')) || (kind==='newsletter' && (!env.MAILERLITE_INTEREST_FIELD_KEY || env.MAILERLITE_INTEREST_FIELD_KEY.startsWith('REPLACE_WITH_')))) throw new Error('Configurazione non disponibile');
  const response=await fetch('https://connect.mailerlite.com/api/subscribers',{
    method:'POST',headers:{Authorization:`Bearer ${env.MAILERLITE_API_KEY}`,'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({email:data.email,fields:{name:data.name,last_name:data.surname,...(kind==='newsletter'?{[env.MAILERLITE_INTEREST_FIELD_KEY]:data.interest.join(', ')}:{})},groups}),
  });
  if (response.status===201) return 'created';
  if (response.status===200) return 'existing';
  throw new Error('Iscrizione non riuscita');
}
