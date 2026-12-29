import type { GuardianViewProps } from '@/views';
import { GuardianBody, guardianTitle } from '@/views/guardian/GuardianParts';

export function GuardianView(props: GuardianViewProps) {
  const { title, lead } = guardianTitle(props);
  return (
    <div className="mtn-guardian">
      <header className="mtn-me__hero">
        <div className="mtn-container">
          <h1 className="mtn-page-title">{title}</h1>
          <p className="mtn-page-lead">{lead}</p>
        </div>
      </header>
      <div className="mtn-container">
        <GuardianBody props={props} buttonClass="mtn-btn mtn-btn--primary" ghostClass="mtn-btn mtn-btn--ghost" />
      </div>
    </div>
  );
}
