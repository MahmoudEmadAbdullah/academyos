import type { LoadingViewProps } from '@/views';
import { AccountShell } from './_account';

function Skel({ w, h = 14, round }: { w?: string; h?: number; round?: boolean }) {
  return <span className="acd-skel" data-round={round || undefined} style={{ inlineSize: w, blockSize: h }} />;
}

export function CourseLoading({ m }: LoadingViewProps) {
  return (
    <div className="acd-cpage" aria-busy="true" aria-label={m.system.loading}>
      <header className="acd-ctop">
        <div className="acd-ctop__paper" aria-hidden="true" />
        <div className="acd-glow acd-ctop__glow" aria-hidden="true" />
        <div className="acd-container acd-ctop__inner">
          <div className="acd-ctop__copy acd-skel-stack">
            <Skel w="220px" h={12} />
            <Skel w="120px" h={12} />
            <Skel w="min(560px, 90%)" h={44} />
            <Skel w="min(440px, 75%)" h={16} />
            <Skel w="300px" h={14} />
          </div>
        </div>
      </header>

      <div className="acd-container acd-cbody" aria-hidden="true">
        <aside className="acd-buy">
          <div className="acd-buy__cover">
            <span className="acd-skel acd-skel--fill" />
          </div>
          <div className="acd-buy__in acd-skel-stack">
            <Skel w="45%" h={30} />
            <Skel w="100%" h={48} round />
            <Skel w="80%" />
            <Skel w="70%" />
            <Skel w="75%" />
          </div>
        </aside>

        <div className="acd-cmain">
          <section className="acd-cblock acd-skel-stack">
            <Skel w="160px" h={24} />
            <Skel w="100%" />
            <Skel w="95%" />
            <Skel w="60%" />
          </section>
          <section className="acd-cblock acd-skel-stack">
            <Skel w="180px" h={24} />
            {[0, 1, 2, 3, 4].map((row) => (
              <Skel key={row} w="100%" h={52} />
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}

export function LessonLoading({ m }: LoadingViewProps) {
  return (
    <div className="acd-lesson" aria-busy="true" aria-label={m.system.loading}>
      <div className="acd-lbar" aria-hidden="true">
        <span className="acd-lbar__back">
          <Skel w="38px" h={38} round />
          <span className="acd-skel-stack acd-skel-stack--tight">
            <Skel w="200px" h={14} />
            <Skel w="90px" h={11} />
          </span>
        </span>
        <Skel w="min(260px, 40%)" h={8} round />
      </div>
      <div className="acd-lesson__grid" aria-hidden="true">
        <div className="acd-lesson__main">
          <div className="acd-lesson__screen">
            <span className="acd-skel acd-skel--screen" />
          </div>
          <div className="acd-skel-stack">
            <Skel w="min(420px, 80%)" h={30} />
            <Skel w="100%" />
            <Skel w="92%" />
            <Skel w="70%" />
          </div>
        </div>
        <aside className="acd-lside">
          <div className="acd-lside__head">
            <Skel w="120px" h={16} />
            <Skel w="40px" h={14} />
          </div>
          <div className="acd-skel-stack acd-skel-rows">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <Skel key={row} w="100%" h={44} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function AccountLoading({ m }: LoadingViewProps) {
  return (
    <AccountShell m={m}>
      <div className="acd-skel-stack" aria-busy="true" aria-label={m.system.loading}>
        <Skel w="min(320px, 70%)" h={34} />
        <Skel w="min(420px, 85%)" h={14} />
        <div className="acd-skel-grid" aria-hidden="true">
          {[0, 1, 2, 3].map((cell) => (
            <Skel key={cell} w="100%" h={84} />
          ))}
        </div>
        <div className="acd-skel-stack acd-skel-rows" aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <Skel key={row} w="100%" h={72} />
          ))}
        </div>
      </div>
    </AccountShell>
  );
}

export function CheckoutLoading({ m }: LoadingViewProps) {
  return (
    <div className="acd-container acd-checkout" aria-busy="true" aria-label={m.system.loading}>
      <header className="acd-checkout__head" aria-hidden="true">
        <Skel w="180px" h={14} />
        <Skel w="min(300px, 70%)" h={38} />
        <Skel w="min(460px, 90%)" h={28} round />
      </header>
      <div className="acd-checkout__grid" aria-hidden="true">
        <section className="acd-checkout__pay acd-skel-stack acd-skel-rows">
          <Skel w="200px" h={22} />
          <Skel w="70%" />
          {[0, 1, 2].map((row) => (
            <Skel key={row} w="100%" h={64} />
          ))}
          <Skel w="100%" h={54} round />
        </section>
        <aside className="acd-summary acd-skel-stack">
          <Skel w="120px" h={18} />
          <Skel w="100%" h={90} />
          <Skel w="80%" />
          <Skel w="65%" />
          <Skel w="100%" h={30} />
        </aside>
      </div>
    </div>
  );
}
