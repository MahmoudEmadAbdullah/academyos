import type { GuardianViewProps } from '@/views';
import { GuardianBody, guardianTitle } from '@/views/guardian/GuardianParts';

export function GuardianView(props: GuardianViewProps) {
  const { title, lead } = guardianTitle(props);
  return (
    <div className="acd-container acd-guardian">
      <header className="acd-acct__head">
        <div>
          <h1>{title}</h1>
          <p>{lead}</p>
        </div>
      </header>
      <GuardianBody props={props} buttonClass="acd-btn acd-btn--primary" ghostClass="acd-btn acd-btn--ghost" />
    </div>
  );
}
