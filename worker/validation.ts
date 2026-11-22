export const interests = ['Mindful Eating', 'Experience Buffet', 'Food Stylist', 'Cucina Naturale'] as const;
export type Interest = typeof interests[number];
export interface Submission { email: string; name: string; surname: string; interest: Interest[]; consent: boolean; website: string }

export function validate(input: unknown, kind: 'newsletter' | 'challenge'): Submission | null {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return null;
  const value = input as Record<string, unknown>;
  if (typeof value.email !== 'string' || typeof value.name !== 'string' || typeof value.surname !== 'string' || typeof value.website !== 'string') return null;
  const email=value.email.trim().toLowerCase();
  const name=value.name.trim();
  const surname=value.surname.trim();
  if (email.length>254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return null;
  if (!name || name.length>100 || /[\x00-\x1f\x7f<>]/.test(name)) return null;
  if (!surname || surname.length>100 || /[\x00-\x1f\x7f<>]/.test(surname)) return null;
  if (value.website.length>500) return null;
  if (kind==='newsletter') {
    if (value.consent !== true && value.consent !== 'true') return null;
    if (!Array.isArray(value.interest) || value.interest.length>interests.length || value.interest.some(item => typeof item !== 'string' || !interests.includes(item as Interest))) return null;
    if (new Set(value.interest).size !== value.interest.length) return null;
  } else if (value.interest !== undefined || value.consent !== undefined) return null;
  return {email,name,surname,interest:kind==='newsletter' ? value.interest as Interest[]:[],consent:kind==='newsletter',website:value.website};
}
