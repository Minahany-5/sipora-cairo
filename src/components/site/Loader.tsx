// The playful loading animation: three drops taking turns to bounce.
export function Loader({ label = "Filling up…" }: { label?: string }) {
  const drops = ["bg-salmon", "bg-aqua", "bg-rose"];
  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-5 px-6 py-16">
      <div className="flex items-end gap-3">
        {drops.map((color, index) => (
          <span
            key={color}
            className={`${color} block h-7 w-5 animate-drip rounded-[50%_50%_50%_50%/62%_62%_38%_38%] shadow-soft`}
            style={{ animationDelay: `${index * 0.16}s` }}
          />
        ))}
      </div>
      <p className="font-display text-lg text-muted-foreground">{label}</p>
    </div>
  );
}
