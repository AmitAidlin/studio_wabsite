// The product list is generated from shop/products.xlsx by `npm run update-shop`.
// Don't edit products.json by hand - edit the Excel file instead.
import productsData from "./products.json";

export type ShopProduct = {
  id: string;
  name: string;
  description: string;
  price: number; // in ILS
  image: string; // main photo: path inside shop-photos/, e.g. "black espresso/01.jpg" ("" if none yet)
  images: string[]; // all photos of the product (the first one is `image`)
  card?: string; // close-up portrait crop of a landscape main photo - used on the product card only
  ratios: number[]; // width / height of each photo: 0.75 (portrait 3:4) or 1.3333 (landscape 4:3)
  oneOfAKind?: boolean; // only one piece exists - can't be ordered more than once
  outOfStock?: boolean; // temporarily out of stock - can't be added to the cart
};

export const CURRENCY = "₪";

export const shopProducts: ShopProduct[] = productsData as ShopProduct[];

// photos are served from the compressed copies in shop-photos/<product folder>/<photo> (made by update-shop)
export const productImageUrl = (image: string) =>
  `${import.meta.env.BASE_URL}shop-photos/${image.split("/").map(encodeURIComponent).join("/")}`;
