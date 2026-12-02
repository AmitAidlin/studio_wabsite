import { Link } from "react-router-dom";
import { productImageUrl } from "@/data/products";

// Photo area of a product card. Every photo is shown whole (never cropped), whatever its width and height:
// it is centred in a fixed 2:3 (portrait) frame, the shape of the portrait photos (1600x2400); landscape photos (2400x1600) fit inside it. Clicking opens the product page, where the photos are shown large.
const ProductGallery = ({ images, alt, to }: { images: string[]; alt: string; to: string }) => {
  if (!images.length) {
    return (
      <Link to={to} className="block w-full aspect-[2/3] bg-[#ece9e4] flex items-center justify-center text-sm tracking-widest uppercase text-gray-400">
        Photo coming soon
      </Link>
    );
  }
  return (
    <Link to={to} className="relative block w-full aspect-[2/3] bg-[#ece9e4]" aria-label={`${alt} - view photos`}>
      <img src={productImageUrl(images[0])} alt={alt} className="absolute inset-0 w-full h-full object-contain" loading="lazy" />
      {images.length > 1 && (
        <span className="absolute bottom-2 right-2 bg-black/55 text-white text-xs px-2 py-1 rounded-sm">
          {images.length} photos
        </span>
      )}
    </Link>
  );
};

export default ProductGallery;
