import type { LoadingViewProps } from '@/views';

function Skel({ w, h = 14, round }: { w?: string; h?: number; round?: boolean }) {
  return <span className="adw-skel" data-round={round || undefined} style={{ inlineSize: w, blockSize: h }} />;
}

export function CourseLoading({ m }: LoadingViewProps) {
  return (
    <div className="adw-course" aria-busy="true" aria-label={m.system.loading}>
      <header className="adw-chero">
        <div className="adw-container adw-chero__inner" data-cover="">
          <div className="adw-chero__copy adw-skel-stack">
            <Skel w="200px" h={12} />
            <Skel w="110px" h={22} round />
            <Skel w="min(520px, 92%)" h={48} />
            <Skel w="min(420px, 80%)" h={16} />
            <Skel w="260px" h={14} />
          </div>
          <div className="adw-chero__cover">
            <span className="adw-skel adw-skel--fill" />
          </div>
        </div>
      </header>

      <div className="adw-container adw-course__grid" aria-hidden="true">
        <aside className="adw-ticket adw-skel-stack">
          <Skel w="50%" h={30} />
          <Skel w="100%" h={50} round />
          <Skel w="80%" />
          <Skel w="70%" />
          <Skel w="75%" />
        </aside>
        <div className="adw-course__main adw-skel-stack">
          <Skel w="170px" h={26} />
          <Skel w="100%" />
          <Skel w="94%" />
          <Skel w="62%" />
          <span className="adw-skel-gap" />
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
    <div className="adw-lesson" aria-busy="true" aria-label={m.system.loading}>
      <div className="adw-stage">
        <div className="adw-container">
          <div className="adw-stage__top" aria-hidden="true">
            <Skel w="220px" h={14} />
            <Skel w="90px" h={14} />
          </div>
          <div className="adw-stage__screen" aria-hidden="true">
            <span className="adw-skel adw-skel--screen" />
          </div>
        </div>
      </div>

      <div className="adw-container adw-lesson__grid" aria-hidden="true">
        <div className="adw-lesson__main adw-skel-stack">
          <Skel w="min(420px, 80%)" h={32} />
          <Skel w="100%" />
          <Skel w="92%" />
          <Skel w="70%" />
        </div>
        <aside className="adw-playlist">
          <div className="adw-playlist__head">
            <Skel w="140px" h={16} />
            <Skel w="40px" h={14} />
          </div>
          <div className="adw-skel-stack adw-skel-rows">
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
    <div className="adw-container adw-orders" aria-busy="true" aria-label={m.system.loading}>
      <div className="adw-skel-stack" aria-hidden="true">
        <Skel w="120px" h={14} />
        <Skel w="min(340px, 75%)" h={44} />
        <Skel w="min(420px, 85%)" h={14} />
      </div>
      <div className="adw-skel-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((cell) => (
          <Skel key={cell} w="100%" h={88} />
        ))}
      </div>
      <div className="adw-skel-stack adw-skel-rows" aria-hidden="true">
        {[0, 1, 2].map((row) => (
          <Skel key={row} w="100%" h={76} />
        ))}
      </div>
    </div>
  );
}

export function CheckoutLoading({ m }: LoadingViewProps) {
  return (
    <div className="adw-container adw-checkout" aria-busy="true" aria-label={m.system.loading}>
      <header className="adw-checkout__head adw-skel-stack" aria-hidden="true">
        <Skel w="170px" h={14} />
        <Skel w="min(320px, 70%)" h={42} />
        <Skel w="min(440px, 90%)" h={28} round />
      </header>
      <div className="adw-checkout__grid" aria-hidden="true">
        <section className="adw-checkout__pay adw-skel-stack adw-skel-rows">
          <Skel w="200px" h={22} />
          {[0, 1, 2].map((row) => (
            <Skel key={row} w="100%" h={66} />
          ))}
          <Skel w="100%" h={56} round />
        </section>
        <aside className="adw-ticket adw-skel-stack">
          <Skel w="100%" h={110} />
          <Skel w="80%" />
          <Skel w="65%" />
          <Skel w="100%" h={32} />
        </aside>
      </div>
    </div>
  );
}
