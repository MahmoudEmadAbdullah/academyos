import type { GuardianViewProps } from '@/views';
import { GuardianBody, guardianTitle } from '@/views/guardian/GuardianParts';

export function GuardianView(props: GuardianViewProps) {
  const { title, lead } = guardianTitle(props);
  return (
    <div className="rwq-container rwq-guardian">
      <header className="rwq-acct__head">
        <div>
          <h1>{title}</h1>
          <p>{lead}</p>
        </div>
      </header>
      <GuardianBody props={props} buttonClass="rwq-btn rwq-btn--primary" ghostClass="rwq-btn rwq-btn--ghost" />
    </div>
  );
}
