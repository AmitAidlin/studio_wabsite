import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { CURRENCY, productImageUrl, shopProducts } from "@/data/products";

// One product: the photos are shown large, whole (any width/height), with arrows, thumbnails and the keyboard
// (left / right arrow keys) to move between them.
const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add, lines } = useCart();
  const product = shopProducts.find((p) => p.id === id);
  const [current, setCurrent] = useState(0);
  const count = product?.images.length ?? 0;
  // width / height of a photo (portrait 3:4 = 0.75, landscape 4:3 = 1.333); 3:4 until we know
  const ratioOf = (i: number) => product?.ratios?.[i] ?? 0.75;

  useEffect(() => {
    window.scrollTo(0, 0);
    setCurrent(0);
  }, [id]);

  const go = useCallback(
    (dir: number) => {
      if (count > 1) setCurrent((c) => (c + dir + count) % count);
    },
    [count]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const goToContact = () => {
    navigate("/");
    setTimeout(() => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }), 300);
  };

  if (!product) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="pt-32 pb-20 px-6 text-center bg-studio-offwhite">
          <p className="text-gray-600 mb-6">This product was not found.</p>
          <Link to="/products" className="text-studio-terracotta underline">Back to all products</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const inCart = lines.some((l) => l.id === product.id);

  return (
    <div className="min-h-screen">
      <Header />
      <div className="pt-28 pb-20 px-6 md:px-12 lg:px-24 bg-studio-offwhite">
        <div className="max-w-6xl mx-auto">
          <Link to="/products" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-studio-terracotta mb-8">
            <ArrowLeft size={16} /> All products
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-10">
            {/* photos: each one in its own format (portrait 3:4 or landscape 4:3), filling the frame with no bands */}
            <div>
              <div className="flex justify-center">
                <div
                  className="relative bg-[#ece9e4]"
                  style={{ aspectRatio: ratioOf(current), width: `min(100%, calc(78vh * ${ratioOf(current)}))` }}
                >
                  {count ? (
                    <img
                      key={product.images[current]}
                      src={productImageUrl(product.images[current])}
                      alt={`${product.name} - photo ${current + 1} of ${count}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-sm tracking-widest uppercase text-gray-400">
                      Photo coming soon
                    </span>
                  )}
                  {count > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => go(-1)}
                        aria-label="Previous photo"
                        className="absolute left-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow"
                      >
                        <ChevronLeft size={22} />
                      </button>
                      <button
                        type="button"
                        onClick={() => go(1)}
                        aria-label="Next photo"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow"
                      >
                        <ChevronRight size={22} />
                      </button>
                      <span className="absolute bottom-2 right-3 bg-black/55 text-white text-xs px-2 py-1 rounded-sm">
                        {current + 1} / {count}
                      </span>
                    </>
                  )}
                </div>
              </div>
              {count > 1 && (
                <div className="flex justify-center gap-2 mt-3 overflow-x-auto pb-1">
                  {product.images.map((img, i) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setCurrent(i)}
                      aria-label={`Photo ${i + 1} of ${count}`}
                      style={{ aspectRatio: ratioOf(i) }}
                      className={`shrink-0 h-20 border-2 rounded-sm overflow-hidden ${
                        i === current ? "border-studio-terracotta" : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={productImageUrl(img)} alt="" className="w-full h-full object-cover" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* details */}
            <div>
              {product.outOfStock && (
                <span className="inline-block text-xs tracking-widest uppercase text-studio-terracotta mb-2 mr-3">Out of stock</span>
              )}
              {product.oneOfAKind && (
                <span className="inline-block text-xs tracking-widest uppercase text-studio-gray mb-2">One of a kind</span>
              )}
              <h1 className="text-3xl md:text-4xl font-light tracking-wide mb-2">{product.name}</h1>
              <p className="text-studio-terracotta font-medium text-2xl mb-6">
                {CURRENCY}
                {product.price}
              </p>
              <p className="text-gray-600 leading-relaxed mb-8">{product.description}</p>

              {product.outOfStock ? (
                <div>
                  <p className="text-sm text-gray-600 mb-3">Temporarily out of stock. Contact us to place a private order.</p>
                  <Button
                    variant="outline"
                    className="w-full border-studio-terracotta text-studio-terracotta hover:bg-studio-terracotta/10 rounded-sm font-light"
                    onClick={goToContact}
                  >
                    Contact for a private order
                  </Button>
                </div>
              ) : (
                <Button
                  className="w-full bg-studio-terracotta hover:bg-studio-terracotta/90 text-studio-offwhite py-3 rounded-sm font-light flex items-center gap-2"
                  onClick={() => {
                    if (product.oneOfAKind && inCart) {
                      toast("Already in your cart", { description: "This piece is one of a kind." });
                      return;
                    }
                    add(product.id);
                    toast.success("Added to cart", { description: product.name });
                  }}
                >
                  <ShoppingBag size={16} /> Add to cart
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ProductDetail;
