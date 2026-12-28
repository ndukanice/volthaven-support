import Script from "next/script";

// A stand-in shop page, to show the widget on a website.
const PRODUCTS = [
  ["⚡", "20W USB-C charger", "N8,500"],
  ["🔋", "10,000mAh power bank", "N18,000"],
  ["🎧", "Wireless earbuds", "N25,000"],
  ["🔊", "Mini Bluetooth speaker", "N22,000"],
];

const PERKS = ["Delivery across Nigeria", "7-day returns", "Up to 6 months warranty"];

export default function Home() {
  return (
    <div className="flex-1 bg-[radial-gradient(ellipse_at_top,#312e81,#0f0b2d_60%)] text-slate-100">
      <main className="mx-auto w-full max-w-3xl px-6 py-16">
        <p className="text-sm font-medium uppercase tracking-widest text-amber-300">
          Gadgets, delivered
        </p>
        <h1 className="mt-2 bg-gradient-to-r from-white to-violet-300 bg-clip-text text-4xl font-bold text-transparent sm:text-5xl">
          VoltHaven Gadgets
        </h1>
        <p className="mt-3 text-slate-300">
          A fictional Lagos shop, built to demonstrate an AI support agent.
        </p>
        <ul className="mt-6 flex flex-wrap gap-2 text-sm">
          {PERKS.map((perk) => (
            <li key={perk} className="rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-violet-100">
              {perk}
            </li>
          ))}
        </ul>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {PRODUCTS.map(([icon, name, price]) => (
            <li key={name} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-violet-400/60 hover:bg-white/10">
              <span aria-hidden className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-2xl">
                {icon}
              </span>
              <div>
                <h2 className="font-medium">{name}</h2>
                <p className="font-semibold text-amber-300">{price}</p>
              </div>
            </li>
          ))}
        </ul>
      </main>
      <Script src="/widget.js" />
    </div>
  );
}
