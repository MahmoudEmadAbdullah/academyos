import type { GuardianViewProps } from '@/views';
import { GuardianBody, guardianTitle } from '@/views/guardian/GuardianParts';

export function GuardianView(props: GuardianViewProps) {
  const { title, lead } = guardianTitle(props);
  return (
    <div className="sdm-guardian">
      <header className="sdm-me__hero">
        <div className="sdm-container">
          <h1 className="sdm-page-title">{title}</h1>
          <p className="sdm-page-lead">{lead}</p>
        </div>
      </header>
      <div className="sdm-container">
        <GuardianBody props={props} buttonClass="sdm-btn sdm-btn--primary" ghostClass="sdm-btn sdm-btn--ghost" />
      </div>
    </div>
  );
}
