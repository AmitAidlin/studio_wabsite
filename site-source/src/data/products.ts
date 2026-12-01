// The product list is generated from shop/products.xlsx by `npm run update-shop`.
// Don't edit products.json by hand - edit the Excel file instead.
import productsData from "./products.json";

export type ShopProduct = {
  id: string;
  name: string;
  description: string;
  price: number; // in ILS
  image: string; // main photo: path inside shop/, e.g. "black espresso/_web/photo.jpg"
  images: string[]; // all photos of the product (the first one is `image`)
  oneOfAKind?: boolean; // only one piece exists - can't be ordered more than once
  outOfStock?: boolean; // temporarily out of stock - can't be added to the cart
};

export const CURRENCY = "₪";

export const shopProducts: ShopProduct[] = productsData as ShopProduct[];

// photos are served from the shop folder itself (shop/<product folder>/_web/<photo>)
export const productImageUrl = (image: string) =>
  `${import.meta.env.BASE_URL}shop/${image.split("/").map(encodeURIComponent).join("/")}`;
