import type { LoadingViewProps } from '@/views';

function Skel({ w, h = 14, round }: { w?: string; h?: number; round?: boolean }) {
  return <span className="atr-skel" data-round={round || undefined} style={{ inlineSize: w, blockSize: h }} />;
}

export function CourseLoading({ m }: LoadingViewProps) {
  return (
    <div className="atr-course" aria-busy="true" aria-label={m.system.loading}>
      <header className="atr-chero">
        <div className="atr-container atr-chero__inner" data-cover="">
          <div className="atr-chero__copy atr-skel-stack">
            <Skel w="200px" h={12} />
            <Skel w="110px" h={22} round />
            <Skel w="min(520px, 92%)" h={48} />
            <Skel w="min(420px, 80%)" h={16} />
            <Skel w="260px" h={14} />
          </div>
          <div className="atr-chero__cover">
            <span className="atr-skel atr-skel--fill" />
          </div>
        </div>
      </header>

      <div className="atr-container atr-course__grid" aria-hidden="true">
        <aside className="atr-ticket atr-skel-stack">
          <Skel w="50%" h={30} />
          <Skel w="100%" h={50} round />
          <Skel w="80%" />
          <Skel w="70%" />
          <Skel w="75%" />
        </aside>
        <div className="atr-course__main atr-skel-stack">
          <Skel w="170px" h={26} />
          <Skel w="100%" />
          <Skel w="94%" />
          <Skel w="62%" />
          <span className="atr-skel-gap" />
          <Skel w="190px" h={26} />
          {[0, 1, 2, 3, 4].map((row) => (
            <Skel key={row} w="100%" h={54} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function LessonLoading({ m }: LoadingViewProps) {
  return (
    <div className="atr-lesson" aria-busy="true" aria-label={m.system.loading}>
      <div className="atr-stage">
        <div className="atr-container">
          <div className="atr-stage__top" aria-hidden="true">
            <Skel w="220px" h={14} />
            <Skel w="90px" h={14} />
          </div>
          <div className="atr-stage__screen" aria-hidden="true">
            <span className="atr-skel atr-skel--screen" />
          </div>
        </div>
      </div>

      <div className="atr-container atr-lesson__grid" aria-hidden="true">
        <div className="atr-lesson__main atr-skel-stack">
          <Skel w="min(420px, 80%)" h={32} />
          <Skel w="100%" />
          <Skel w="92%" />
          <Skel w="70%" />
        </div>
        <aside className="atr-playlist">
          <div className="atr-playlist__head">
            <Skel w="140px" h={16} />
            <Skel w="40px" h={14} />
          </div>
          <div className="atr-skel-stack atr-skel-rows">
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
    <div className="atr-container atr-orders" aria-busy="true" aria-label={m.system.loading}>
      <div className="atr-skel-stack" aria-hidden="true">
        <Skel w="120px" h={14} />
        <Skel w="min(340px, 75%)" h={44} />
        <Skel w="min(420px, 85%)" h={14} />
      </div>
      <div className="atr-skel-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((cell) => (
          <Skel key={cell} w="100%" h={88} />
        ))}
      </div>
      <div className="atr-skel-stack atr-skel-rows" aria-hidden="true">
        {[0, 1, 2].map((row) => (
          <Skel key={row} w="100%" h={76} />
        ))}
      </div>
    </div>
  );
}

export function CheckoutLoading({ m }: LoadingViewProps) {
  return (
    <div className="atr-container atr-checkout" aria-busy="true" aria-label={m.system.loading}>
      <header className="atr-checkout__head atr-skel-stack" aria-hidden="true">
        <Skel w="170px" h={14} />
        <Skel w="min(320px, 70%)" h={42} />
        <Skel w="min(440px, 90%)" h={28} round />
      </header>
      <div className="atr-checkout__grid" aria-hidden="true">
        <section className="atr-checkout__pay atr-skel-stack atr-skel-rows">
          <Skel w="200px" h={22} />
          {[0, 1, 2].map((row) => (
            <Skel key={row} w="100%" h={66} />
          ))}
          <Skel w="100%" h={56} round />
        </section>
        <aside className="atr-ticket atr-skel-stack">
          <Skel w="100%" h={110} />
          <Skel w="80%" />
          <Skel w="65%" />
          <Skel w="100%" h={32} />
        </aside>
      </div>
    </div>
  );
}
