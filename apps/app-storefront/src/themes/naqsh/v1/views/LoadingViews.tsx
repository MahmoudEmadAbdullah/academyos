import type { LoadingViewProps } from '@/views';

function Skel({ w, h = 14, round }: { w?: string; h?: number; round?: boolean }) {
  return <span className="nqs-skel" data-round={round || undefined} style={{ inlineSize: w, blockSize: h }} />;
}

export function CourseLoading({ m }: LoadingViewProps) {
  return (
    <div className="nqs-course" aria-busy="true" aria-label={m.system.loading}>
      <header className="nqs-chero">
        <div className="nqs-container nqs-chero__inner" data-cover="">
          <div className="nqs-chero__copy nqs-skel-stack">
            <Skel w="200px" h={12} />
            <Skel w="110px" h={22} round />
            <Skel w="min(520px, 92%)" h={48} />
            <Skel w="min(420px, 80%)" h={16} />
            <Skel w="260px" h={14} />
          </div>
          <div className="nqs-chero__cover">
            <span className="nqs-skel nqs-skel--fill" />
          </div>
        </div>
      </header>

      <div className="nqs-container nqs-course__grid" aria-hidden="true">
        <aside className="nqs-ticket nqs-skel-stack">
          <Skel w="50%" h={30} />
          <Skel w="100%" h={50} round />
          <Skel w="80%" />
          <Skel w="70%" />
          <Skel w="75%" />
        </aside>
        <div className="nqs-course__main nqs-skel-stack">
          <Skel w="170px" h={26} />
          <Skel w="100%" />
          <Skel w="94%" />
          <Skel w="62%" />
          <span className="nqs-skel-gap" />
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
    <div className="nqs-lesson" aria-busy="true" aria-label={m.system.loading}>
      <div className="nqs-stage">
        <div className="nqs-container">
          <div className="nqs-stage__top" aria-hidden="true">
            <Skel w="220px" h={14} />
            <Skel w="90px" h={14} />
          </div>
          <div className="nqs-stage__screen" aria-hidden="true">
            <span className="nqs-skel nqs-skel--screen" />
          </div>
        </div>
      </div>

      <div className="nqs-container nqs-lesson__grid" aria-hidden="true">
        <div className="nqs-lesson__main nqs-skel-stack">
          <Skel w="min(420px, 80%)" h={32} />
          <Skel w="100%" />
          <Skel w="92%" />
          <Skel w="70%" />
        </div>
        <aside className="nqs-playlist">
          <div className="nqs-playlist__head">
            <Skel w="140px" h={16} />
            <Skel w="40px" h={14} />
          </div>
          <div className="nqs-skel-stack nqs-skel-rows">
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
    <div className="nqs-container nqs-orders" aria-busy="true" aria-label={m.system.loading}>
      <div className="nqs-skel-stack" aria-hidden="true">
        <Skel w="120px" h={14} />
        <Skel w="min(340px, 75%)" h={44} />
        <Skel w="min(420px, 85%)" h={14} />
      </div>
      <div className="nqs-skel-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((cell) => (
          <Skel key={cell} w="100%" h={88} />
        ))}
      </div>
      <div className="nqs-skel-stack nqs-skel-rows" aria-hidden="true">
        {[0, 1, 2].map((row) => (
          <Skel key={row} w="100%" h={76} />
        ))}
      </div>
    </div>
  );
}

export function CheckoutLoading({ m }: LoadingViewProps) {
  return (
    <div className="nqs-container nqs-checkout" aria-busy="true" aria-label={m.system.loading}>
      <header className="nqs-checkout__head nqs-skel-stack" aria-hidden="true">
        <Skel w="170px" h={14} />
        <Skel w="min(320px, 70%)" h={42} />
        <Skel w="min(440px, 90%)" h={28} round />
      </header>
      <div className="nqs-checkout__grid" aria-hidden="true">
        <section className="nqs-checkout__pay nqs-skel-stack nqs-skel-rows">
          <Skel w="200px" h={22} />
          {[0, 1, 2].map((row) => (
            <Skel key={row} w="100%" h={66} />
          ))}
          <Skel w="100%" h={56} round />
        </section>
        <aside className="nqs-ticket nqs-skel-stack">
          <Skel w="100%" h={110} />
          <Skel w="80%" />
          <Skel w="65%" />
          <Skel w="100%" h={32} />
        </aside>
      </div>
    </div>
  );
}
