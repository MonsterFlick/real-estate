import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { getAuthenticatedAgent } from '../lib/crmAuth';

export async function CrmAuthGate({ children }: { children: ReactNode }) {
  const agent = await getAuthenticatedAgent();
  if (!agent) {
    redirect('/crm/login');
  }
  return <>{children}</>;
}
