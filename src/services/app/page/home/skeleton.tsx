"use client";

/** 홈 첫 화면의 Suspense fallback. 사진이 들어올 자리를 천 색으로 비워 둔다. */
export function HomeSkeleton() {
  return (
    <main className="shop-home" aria-busy="true">
      <div className="do-stage">
        <div className="do-portrait" />
      </div>
    </main>
  );
}
