import { Link } from "react-router-dom";
import { productImageUrl } from "@/data/products";

// Photo area of a product card: the main photo a fixed 3:4 (portrait) frame - the photos are cropped to 3:4 / 4:3 when the site is built, so a portrait main photo fits exactly. Clicking opens the product page, where the photos are shown large.
const ProductGallery = ({ images, card, alt, to }: { images: string[]; card?: string; alt: string; to: string }) => {
  if (!images.length) {
    return (
      <Link to={to} className="block w-full aspect-[3/4] bg-[#ece9e4] flex items-center justify-center text-sm tracking-widest uppercase text-gray-400">
        Photo coming soon
      </Link>
    );
  }
  return (
    <Link to={to} className="relative block w-full aspect-[3/4] bg-[#ece9e4]" aria-label={`${alt} - view photos`}>
      <img src={productImageUrl(card || images[0])} alt={alt} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
      {images.length > 1 && (
        <span className="absolute bottom-2 right-2 bg-black/55 text-white text-xs px-2 py-1 rounded-sm">
          {images.length} photos
        </span>
      )}
    </Link>
  );
};

export default ProductGallery;
