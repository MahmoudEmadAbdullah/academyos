import type { GuardianViewProps } from '@/views';
import { GuardianBody, guardianTitle } from '@/views/guardian/GuardianParts';

export function GuardianView(props: GuardianViewProps) {
  const { title, lead } = guardianTitle(props);
  return (
    <div className="nqs-guardian">
      <header className="nqs-me__hero">
        <div className="nqs-container">
          <h1 className="nqs-page-title">{title}</h1>
          <p className="nqs-page-lead">{lead}</p>
        </div>
      </header>
      <div className="nqs-container">
        <GuardianBody props={props} buttonClass="nqs-btn nqs-btn--primary" ghostClass="nqs-btn nqs-btn--ghost" />
      </div>
    </div>
  );
}
