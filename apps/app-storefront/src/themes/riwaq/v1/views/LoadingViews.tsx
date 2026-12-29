import type { LoadingViewProps } from '@/views';
import { AccountShell } from './_account';

function Skel({ w, h = 14, round }: { w?: string; h?: number; round?: boolean }) {
  return <span className="rwq-skel" data-round={round || undefined} style={{ inlineSize: w, blockSize: h }} />;
}

export function CourseLoading({ m }: LoadingViewProps) {
  return (
    <div className="rwq-cpage" aria-busy="true" aria-label={m.system.loading}>
      <header className="rwq-ctop">
        <div className="rwq-ctop__paper" aria-hidden="true" />
        <div className="rwq-glow rwq-ctop__glow" aria-hidden="true" />
        <div className="rwq-container rwq-ctop__inner">
          <div className="rwq-ctop__copy rwq-skel-stack">
            <Skel w="220px" h={12} />
            <Skel w="120px" h={12} />
            <Skel w="min(560px, 90%)" h={44} />
            <Skel w="min(440px, 75%)" h={16} />
            <Skel w="300px" h={14} />
          </div>
        </div>
      </header>

      <div className="rwq-container rwq-cbody" aria-hidden="true">
        <aside className="rwq-buy">
          <div className="rwq-buy__cover">
            <span className="rwq-skel rwq-skel--fill" />
          </div>
          <div className="rwq-buy__in rwq-skel-stack">
            <Skel w="45%" h={30} />
            <Skel w="100%" h={48} round />
            <Skel w="80%" />
            <Skel w="70%" />
            <Skel w="75%" />
          </div>
        </aside>

        <div className="rwq-cmain">
          <section className="rwq-cblock rwq-skel-stack">
            <Skel w="160px" h={24} />
            <Skel w="100%" />
            <Skel w="95%" />
            <Skel w="60%" />
          </section>
          <section className="rwq-cblock rwq-skel-stack">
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
    <div className="rwq-lesson" aria-busy="true" aria-label={m.system.loading}>
      <div className="rwq-lbar" aria-hidden="true">
        <span className="rwq-lbar__back">
          <Skel w="38px" h={38} round />
          <span className="rwq-skel-stack rwq-skel-stack--tight">
            <Skel w="200px" h={14} />
            <Skel w="90px" h={11} />
          </span>
        </span>
        <Skel w="min(260px, 40%)" h={8} round />
      </div>
      <div className="rwq-lesson__grid" aria-hidden="true">
        <div className="rwq-lesson__main">
          <div className="rwq-lesson__screen">
            <span className="rwq-skel rwq-skel--screen" />
          </div>
          <div className="rwq-skel-stack">
            <Skel w="min(420px, 80%)" h={30} />
            <Skel w="100%" />
            <Skel w="92%" />
            <Skel w="70%" />
          </div>
        </div>
        <aside className="rwq-lside">
          <div className="rwq-lside__head">
            <Skel w="120px" h={16} />
            <Skel w="40px" h={14} />
          </div>
          <div className="rwq-skel-stack rwq-skel-rows">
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
      <div className="rwq-skel-stack" aria-busy="true" aria-label={m.system.loading}>
        <Skel w="min(320px, 70%)" h={34} />
        <Skel w="min(420px, 85%)" h={14} />
        <div className="rwq-skel-grid" aria-hidden="true">
          {[0, 1, 2, 3].map((cell) => (
            <Skel key={cell} w="100%" h={84} />
          ))}
        </div>
        <div className="rwq-skel-stack rwq-skel-rows" aria-hidden="true">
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
    <div className="rwq-container rwq-checkout" aria-busy="true" aria-label={m.system.loading}>
      <header className="rwq-checkout__head" aria-hidden="true">
        <Skel w="180px" h={14} />
        <Skel w="min(300px, 70%)" h={38} />
        <Skel w="min(460px, 90%)" h={28} round />
      </header>
      <div className="rwq-checkout__grid" aria-hidden="true">
        <section className="rwq-checkout__pay rwq-skel-stack rwq-skel-rows">
          <Skel w="200px" h={22} />
          <Skel w="70%" />
          {[0, 1, 2].map((row) => (
            <Skel key={row} w="100%" h={64} />
          ))}
          <Skel w="100%" h={54} round />
        </section>
        <aside className="rwq-summary rwq-skel-stack">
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
