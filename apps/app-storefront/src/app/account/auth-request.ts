import { cache } from 'react';

export interface AuthRequestState {
  step: 'email' | 'code';
  email?: string;
  error?: string;
  resent?: boolean;
}

export const authRequest = cache((): AuthRequestState => ({ step: 'email' }));
