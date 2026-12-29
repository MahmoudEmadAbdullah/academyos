import { CopyValue } from '@/app/account/orders/copy-value';
import { profileShareAction } from '@/app/account/profile-actions';
import type { Messages } from '@/lib/i18n';
import { profileHref, type ProfileShare } from '@/lib/profile-types';

export function ProfileShareCard({ m, share, origin }: { m: Messages; share: ProfileShare; origin: string }) {
  const link = share.enabled && share.token ? `${origin}${profileHref(share.token)}` : null;

  return (
    <section id="profile-share" className="sc-share" data-on={link ? '' : undefined} aria-labelledby="profile-share-title">
      <div className="sc-share__copy">
        <h2 id="profile-share-title">{m.profile.shareTitle}</h2>
        <p>{m.profile.shareText}</p>
      </div>
      <form action={profileShareAction} className="sc-share__actions">
        {link ? (
          <>
            <span className="sc-share__on">{m.profile.shareOn}</span>
            <CopyValue value={link} />
            <div className="sc-share__row">
              <a href={profileHref(share.token!)} target="_blank" rel="noopener" className="sc-share__link">
                {m.profile.shareOpen}
              </a>
              <button type="submit" name="action" value="rotate" className="sc-share__link" title={m.profile.shareRotateHint}>
                {m.profile.shareRotate}
              </button>
              <button type="submit" name="action" value="disable" className="sc-share__link sc-share__link--muted">
                {m.profile.shareDisable}
              </button>
            </div>
          </>
        ) : (
          <button type="submit" name="action" value="enable" className="sc-button">
            {m.profile.shareEnable}
          </button>
        )}
      </form>
    </section>
  );
}
