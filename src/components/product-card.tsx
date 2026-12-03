import type { Product } from "@/lib/types";
import { formatPeso } from "@/lib/format";
import { lowestPrice } from "@/lib/menu";
import { ProductImage } from "./photo";
import { AddToCart } from "./add-to-cart";

export function ProductCard({ product, categoryName }: { product: Product; categoryName?: string }) {
  const from = lowestPrice(product);
  const hasOptions = (product.variants?.length ?? 0) > 1;
  return (
    <article className="zoom-host card-lift flex h-full flex-col rounded-sm bg-[#fffdf9] p-3 pb-4">
      <ProductImage src={product.image_url} alt={product.name} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 90vw" className="aspect-[4/5]" />
      <div className="flex flex-1 flex-col px-1 pt-4">
        {(categoryName || product.is_featured) && (
          <p className="text-[0.8125rem] text-warmgray">
            {product.is_featured && <span className="font-semibold text-caramel">Best seller</span>}
            {product.is_featured && categoryName && <span aria-hidden="true">, </span>}
            {categoryName && <span>{categoryName}</span>}
          </p>
        )}
        <div className="mt-0.5 flex items-baseline justify-between gap-3">
          <h3 className="font-semibold leading-snug">{product.name}</h3>
          <p className="tabular shrink-0 text-[0.9375rem]">
            {hasOptions && <span className="text-warmgray">from </span>}
            {formatPeso(from)}
          </p>
        </div>
        {product.description && <p className="mt-1.5 line-clamp-2 text-[0.9375rem] leading-relaxed text-warmgray">{product.description}</p>}
        {!product.is_available && <p className="mt-2 text-[0.8125rem] font-medium text-danger">Sold out today</p>}
        <div className="mt-auto pt-4">
          <AddToCart product={product} compact />
        </div>
      </div>
    </article>
  );
}
