import Script from "next/script";

// A stand-in shop page, to show the widget on a website.
const PRODUCTS = [
  ["20W USB-C charger", "N8,500"],
  ["10,000mAh power bank", "N18,000"],
  ["Wireless earbuds", "N25,000"],
  ["Mini Bluetooth speaker", "N22,000"],
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold">VoltHaven Gadgets</h1>
      <p className="mt-2 opacity-70">
        A fictional Lagos shop, built to demonstrate an AI support agent.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {PRODUCTS.map(([name, price]) => (
          <li key={name} className="rounded-xl border border-zinc-300 p-5 dark:border-zinc-700">
            <h2 className="font-medium">{name}</h2>
            <p className="opacity-70">{price}</p>
          </li>
        ))}
      </ul>
      <Script src="/widget.js" />
    </main>
  );
}
