import type { GuardianViewProps } from '@/views';
import { GuardianBody, guardianTitle } from '@/views/guardian/GuardianParts';

export function GuardianView(props: GuardianViewProps) {
  const { title, lead } = guardianTitle(props);
  return (
    <div className="hsa-guardian">
      <header className="hsa-me__hero">
        <div className="hsa-container">
          <h1 className="hsa-page-title">{title}</h1>
          <p className="hsa-page-lead">{lead}</p>
        </div>
      </header>
      <div className="hsa-container">
        <GuardianBody props={props} buttonClass="hsa-btn hsa-btn--primary" ghostClass="hsa-btn hsa-btn--ghost" />
      </div>
    </div>
  );
}
