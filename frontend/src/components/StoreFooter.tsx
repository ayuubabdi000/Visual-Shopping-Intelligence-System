import BrandMark from "@/components/BrandMark";
import { DEMO_NOTICE, STORE_NAME } from "@/lib/demo-store";

const COLUMNS = [
  { title: "Shop", items: ["Apparel", "Footwear", "Accessories", "Personal Care"] },
  { title: "Customer care", items: ["Help", "Returns", "Contact"] },
  { title: "Company", items: ["About"] },
];

/** Store footer. The links are part of the simulation and lead nowhere, so they are plain text. */
export default function StoreFooter() {
  return (
    <footer className="mt-16 bg-espresso text-white/80">
      <div className="mx-auto grid max-w-[1360px] gap-10 px-5 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-10">
        <div className="max-w-sm">
          <p className="flex items-center gap-2.5 text-lg font-bold text-white">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-white">
              <BrandMark className="h-6 w-6" />
            </span>
            {STORE_NAME}
          </p>
          <p className="mt-4 text-sm leading-relaxed">
            A demo fashion store that shows visual product search: shop with a photo instead of keywords.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h2 className="text-xs font-semibold tracking-[0.08em] text-white uppercase">{column.title}</h2>
            <ul className="mt-4 flex flex-col gap-2 text-sm">
              {column.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-2 px-5 py-6 text-xs leading-relaxed text-white/65 md:px-10">
          <p className="text-white/85">{DEMO_NOTICE}</p>
          <p>Powered by the Visual Shopping Intelligence System: ResNet50 image features and cosine similarity.</p>
          <p>Product images: Fashion Product Images dataset (Kaggle).</p>
        </div>
      </div>
    </footer>
  );
}
