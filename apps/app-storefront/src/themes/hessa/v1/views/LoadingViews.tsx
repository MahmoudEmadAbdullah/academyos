import type { LoadingViewProps } from '@/views';

function Skel({ w, h = 14, round }: { w?: string; h?: number; round?: boolean }) {
  return <span className="hsa-skel" data-round={round || undefined} style={{ inlineSize: w, blockSize: h }} />;
}

export function CourseLoading({ m }: LoadingViewProps) {
  return (
    <div className="hsa-course" aria-busy="true" aria-label={m.system.loading}>
      <header className="hsa-chero">
        <div className="hsa-container hsa-chero__inner" data-cover="">
          <div className="hsa-chero__copy hsa-skel-stack">
            <Skel w="200px" h={12} />
            <Skel w="110px" h={22} round />
            <Skel w="min(520px, 92%)" h={48} />
            <Skel w="min(420px, 80%)" h={16} />
            <Skel w="260px" h={14} />
          </div>
          <div className="hsa-chero__cover">
            <span className="hsa-skel hsa-skel--fill" />
          </div>
        </div>
      </header>

      <div className="hsa-container hsa-course__grid" aria-hidden="true">
        <aside className="hsa-ticket hsa-skel-stack">
          <Skel w="50%" h={30} />
          <Skel w="100%" h={50} round />
          <Skel w="80%" />
          <Skel w="70%" />
          <Skel w="75%" />
        </aside>
        <div className="hsa-course__main hsa-skel-stack">
          <Skel w="170px" h={26} />
          <Skel w="100%" />
          <Skel w="94%" />
          <Skel w="62%" />
          <span className="hsa-skel-gap" />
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
    <div className="hsa-lesson" aria-busy="true" aria-label={m.system.loading}>
      <div className="hsa-stage">
        <div className="hsa-container">
          <div className="hsa-stage__top" aria-hidden="true">
            <Skel w="220px" h={14} />
            <Skel w="90px" h={14} />
          </div>
          <div className="hsa-stage__screen" aria-hidden="true">
            <span className="hsa-skel hsa-skel--screen" />
          </div>
        </div>
      </div>

      <div className="hsa-container hsa-lesson__grid" aria-hidden="true">
        <div className="hsa-lesson__main hsa-skel-stack">
          <Skel w="min(420px, 80%)" h={32} />
          <Skel w="100%" />
          <Skel w="92%" />
          <Skel w="70%" />
        </div>
        <aside className="hsa-playlist">
          <div className="hsa-playlist__head">
            <Skel w="140px" h={16} />
            <Skel w="40px" h={14} />
          </div>
          <div className="hsa-skel-stack hsa-skel-rows">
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
    <div className="hsa-container hsa-orders" aria-busy="true" aria-label={m.system.loading}>
      <div className="hsa-skel-stack" aria-hidden="true">
        <Skel w="120px" h={14} />
        <Skel w="min(340px, 75%)" h={44} />
        <Skel w="min(420px, 85%)" h={14} />
      </div>
      <div className="hsa-skel-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((cell) => (
          <Skel key={cell} w="100%" h={88} />
        ))}
      </div>
      <div className="hsa-skel-stack hsa-skel-rows" aria-hidden="true">
        {[0, 1, 2].map((row) => (
          <Skel key={row} w="100%" h={76} />
        ))}
      </div>
    </div>
  );
}

export function CheckoutLoading({ m }: LoadingViewProps) {
  return (
    <div className="hsa-container hsa-checkout" aria-busy="true" aria-label={m.system.loading}>
      <header className="hsa-checkout__head hsa-skel-stack" aria-hidden="true">
        <Skel w="170px" h={14} />
        <Skel w="min(320px, 70%)" h={42} />
        <Skel w="min(440px, 90%)" h={28} round />
      </header>
      <div className="hsa-checkout__grid" aria-hidden="true">
        <section className="hsa-checkout__pay hsa-skel-stack hsa-skel-rows">
          <Skel w="200px" h={22} />
          {[0, 1, 2].map((row) => (
            <Skel key={row} w="100%" h={66} />
          ))}
          <Skel w="100%" h={56} round />
        </section>
        <aside className="hsa-ticket hsa-skel-stack">
          <Skel w="100%" h={110} />
          <Skel w="80%" />
          <Skel w="65%" />
          <Skel w="100%" h={32} />
        </aside>
      </div>
    </div>
  );
}
