export function PageIntro({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="container-cafe pt-14 pb-10 md:pt-20 md:pb-12">
      <h1 className="text-[clamp(2.75rem,6vw,4.5rem)] leading-[1.02]">{title}</h1>
      {children && <div className="mt-5 max-w-2xl text-lg leading-relaxed text-warmgray">{children}</div>}
    </div>
  );
}
