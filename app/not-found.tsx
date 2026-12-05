import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#F7FAF6] text-[#144E42]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 -top-40 h-96 w-96 rounded-full bg-[#A8E959]/15 blur-3xl"
      />

      <header className="relative z-10 w-full border-b border-[#144E42]/10 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-10 lg:px-16">
          <Link href="/" aria-label="Arecyl home" className="flex items-center gap-2">
            <Image
              src="/images/logo.png"
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
              priority
            />
            <span className="text-xl font-bold tracking-tight">Arecyl</span>
          </Link>
          <Link
            href="/marketplace"
            className="hidden items-center gap-2 text-sm font-semibold transition-colors hover:text-[#398A50] sm:flex"
          >
            Explore marketplace
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <section className="relative mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-6 py-12 sm:px-10 md:grid-cols-2 lg:gap-20 lg:px-16 lg:py-20">
        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#144E42]/10 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#397A47] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#A8E959]" />
            404 · Off the grid
          </div>
          <h1 className="font-parkinsans text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Looks like this page got{" "}
            <span className="text-[#398A50]">recycled.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-[#52655D] sm:text-lg">
            The page you’re looking for isn’t here. It may have moved on to a
            new life — let’s get you back to the good stuff.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#144E42] px-7 py-4 font-semibold text-white shadow-lg shadow-[#144E42]/15 transition-colors hover:bg-[#0F3B32] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#144E42]"
            >
              Back to home
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/marketplace"
              className="inline-flex min-h-14 items-center justify-center rounded-xl border border-[#144E42]/15 bg-white px-7 py-4 font-semibold transition-colors hover:border-[#144E42]/30 hover:bg-[#F0F6ED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#144E42] sm:hidden"
            >
              Explore marketplace
            </Link>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="relative mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center"
        >
          <div className="absolute inset-[8%] rounded-full border border-dashed border-[#144E42]/15" />
          <div className="absolute inset-[17%] rounded-full bg-[#E8F4DE]" />
          <div className="absolute right-[10%] top-[12%] h-7 w-7 rounded-full bg-[#A8E959]" />
          <div className="absolute bottom-[13%] left-[12%] h-4 w-4 rounded-full bg-[#144E42]/20" />

          <div className="relative flex h-[68%] w-[68%] rotate-[-5deg] flex-col items-center justify-center rounded-[2rem] bg-[#144E42] shadow-2xl shadow-[#144E42]/20">
            <span className="font-parkinsans text-[clamp(5rem,15vw,9rem)] font-bold leading-none tracking-[-0.09em] text-white">
              404
            </span>
            <span className="mt-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#A8E959]">
              page not found
            </span>
          </div>

          <div className="absolute bottom-[14%] right-[8%] flex h-20 w-20 rotate-[10deg] items-center justify-center rounded-2xl bg-[#A8E959] text-[#144E42] shadow-lg shadow-[#144E42]/10 sm:h-24 sm:w-24">
            <svg viewBox="0 0 48 48" className="h-11 w-11 sm:h-14 sm:w-14" fill="none">
              <path
                d="m23.8 7.5 4.7 2.7-3.1 1.8-4.7-2.7 3.1-1.8Zm-8.3 7.2 4.8 2.8-2.9 1.7-4.8-2.8 2.9-1.7Zm16.8 0 2.9 1.7-4.8 2.8-2.9-1.7 4.8-2.8ZM8.7 24.9l2.9-1.7v5.5l-2.9 1.7v-5.5Zm27.7-1.7 2.9 1.7v5.5l-2.9-1.7v-5.5ZM15.5 37.1h5.7l-2.9-5-2.8 1.6v3.4Zm16.9 0h-5.7l2.9-5 2.8 1.6v3.4Z"
                fill="currentColor"
              />
              <path
                d="m19.7 9.3-7.9 4.6a5.8 5.8 0 0 0-2.9 5v2.7m28.2 0v-2.7a5.8 5.8 0 0 0-2.9-5l-2.4-1.4m-19 18.7 2.4 1.4a5.8 5.8 0 0 0 5.8 0l2.4-1.4m8.4 0 2.4-1.4a5.8 5.8 0 0 0 2.9-5v-2.7"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
              />
            </svg>
          </div>
        </div>
      </section>

      <footer className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-6 text-xs text-[#718078] sm:px-10 lg:px-16">
        Arecyl · Giving recyclables a new life
      </footer>
    </main>
  );
}
