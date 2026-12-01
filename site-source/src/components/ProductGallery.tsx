import { useState } from "react";
import { productImageUrl } from "@/data/products";

// Main photo + small thumbnails to switch between the product's photos (thumbnails only when there are 2+).
const ProductGallery = ({ images, alt }: { images: string[]; alt: string }) => {
  const [current, setCurrent] = useState(0);
  const list = images.length ? images : [];
  if (!list.length) return <div className="w-full aspect-[4/5] bg-gray-100" />;

  return (
    <div>
      <img
        src={productImageUrl(list[current])}
        alt={alt}
        className="w-full aspect-[4/5] object-contain bg-[#ece9e4]"
        loading="lazy"
      />
      {list.length > 1 && (
        <div className="flex gap-2 p-2 bg-white overflow-x-auto">
          {list.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => setCurrent(i)}
              aria-label={`Photo ${i + 1} of ${list.length}`}
              className={`shrink-0 w-14 h-14 rounded-sm overflow-hidden border-2 ${
                i === current ? "border-studio-terracotta" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img src={productImageUrl(img)} alt="" className="w-full h-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
