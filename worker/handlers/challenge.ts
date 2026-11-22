import { subscribe, type Env } from '../mailerlite';
import type { Submission } from '../validation';
export function challenge(data: Submission, env: Env) { return subscribe(data,env,'challenge'); }
