import type { GuardianViewProps } from '@/views';
import { GuardianBody, guardianTitle } from '@/views/guardian/GuardianParts';

export function GuardianView(props: GuardianViewProps) {
  const { title, lead } = guardianTitle(props);
  return (
    <div className="adw-guardian">
      <header className="adw-me__hero">
        <div className="adw-container">
          <h1 className="adw-page-title">{title}</h1>
          <p className="adw-page-lead">{lead}</p>
        </div>
      </header>
      <div className="adw-container">
        <GuardianBody props={props} buttonClass="adw-btn adw-btn--primary" ghostClass="adw-btn adw-btn--ghost" />
      </div>
    </div>
  );
}
