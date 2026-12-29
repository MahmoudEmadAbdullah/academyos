import type { GuardianViewProps } from '@/views';
import { GuardianBody, guardianTitle } from '@/views/guardian/GuardianParts';

export function GuardianView(props: GuardianViewProps) {
  const { title, lead } = guardianTitle(props);
  return (
    <div className="atr-guardian">
      <header className="atr-me__hero">
        <div className="atr-container">
          <h1 className="atr-page-title">{title}</h1>
          <p className="atr-page-lead">{lead}</p>
        </div>
      </header>
      <div className="atr-container">
        <GuardianBody props={props} buttonClass="atr-btn atr-btn--primary" ghostClass="atr-btn atr-btn--ghost" />
      </div>
    </div>
  );
}
