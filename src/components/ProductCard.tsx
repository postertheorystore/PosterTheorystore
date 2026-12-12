
import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, ShoppingBag, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import ProductModal from "./ProductModal";
import { useWishlist } from "../context/WishlistContext";

interface ProductProps {
  id: number;
  title: string;
  price?: number;
  promotional_price?: number | string | null;
  image: string;
  collection?: string;
  collection_name?: string;
  description?: string;
  layout?: string;
  available_sizes?: number[];
  available_layouts?: number[];
  promotionSelection?: {
    size: string;
    promotionId: number;
    quantity: number;
  };
  frameColor?: "black" | "white";
  [key: string]: any;
}

export default function ProductCard({
  promotionSelection,
  ...props
}: ProductProps) {
  const {
    id,
    title,
    price,
    promotional_price,
    image,
    collection_name,
    layout,
    frameColor,
  } = props;

  const [modalProduct, setModalProduct] = useState<any | null>(null);
  const { isFavourite, toggleFavourite } = useWishlist();

  const liked = isFavourite(id);
  const displayPrice = price;
  const promotionalPrice = Number(promotional_price);

  const hasPromotionalPrice =
    displayPrice != null &&
    promotional_price != null &&
    Number.isFinite(promotionalPrice) &&
    promotionalPrice > Number(displayPrice);

  const openModal = () => setModalProduct(props);

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.4 }}
        className="
          group relative flex flex-col
          bg-z-paper border border-z-ink
          p-2 sm:p-2.5
          shadow-[5px_5px_0px_0px_var(--color-z-shadow)]
          hover:shadow-[8px_8px_0px_0px_var(--color-z-shadow)]
          hover:-translate-x-0.5 hover:-translate-y-0.5
          transition-all duration-300
        "
      >
        {/* PRODUCT IMAGE */}
        <div className="relative">

          {/* Wishlist */}
          <button
            type="button"
            onClick={async (e) => {
              e.stopPropagation();
              await toggleFavourite(id);
            }}
            aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
            className="
              absolute top-2 right-2 z-30
              w-8 h-8 flex items-center justify-center
              bg-z-paper border border-z-ink text-z-ink
              opacity-0 translate-y-1
              group-hover:opacity-100 group-hover:translate-y-0
              transition-all duration-300
            "
          >
            <Heart
              className={`w-4 h-4 ${
                liked ? "fill-red-500 text-red-500" : ""
              }`}
            />
          </button>

          {/* Image container with dynamic frame */}
<div
  onClick={openModal}
  className={`
    relative aspect-[4/5] overflow-hidden
    cursor-pointer transition-all duration-300
    ${
      frameColor === "black"
        ? "bg-[#171717] p-3 sm:p-4"
        : frameColor === "white"
        ? "bg-[#f5f5f2] p-3 sm:p-4"
        : "bg-transparent border border-z-ink"
    }
  `}
  style={
    frameColor === "white"
      ? { border: "1px solid #d8d8d2" }
      : frameColor === "black"
      ? { border: "1px solid #111111" }
      : undefined
  }
>
  <div className="relative w-full h-full overflow-hidden bg-white">
    {image ? (
      <img
        src={image}
        alt={title}
        loading="lazy"
        className="
          w-full h-full object-cover
          transition-transform duration-700
          group-hover:scale-[1.04]
        "
      />
    ) : (
      <div className="w-full h-full flex items-center justify-center bg-z-paper">
        <span className="font-mono text-[10px] text-z-muted uppercase tracking-widest">
          No Image
        </span>
      </div>
    )}
  </div>

  {/* Quick View */}
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      openModal();
    }}
    className="
      absolute left-1/2 bottom-4
      -translate-x-1/2 translate-y-3
      opacity-0 group-hover:opacity-100
      group-hover:translate-y-0
      transition-all duration-300
      bg-z-paper text-z-ink border border-z-ink
      px-4 py-2 flex items-center gap-2
      font-mono text-[9px] font-bold uppercase tracking-wider
      shadow-[3px_3px_0px_0px_var(--color-z-shadow)]
      whitespace-nowrap
    "
  >
    <Eye className="w-3.5 h-3.5" />
    Quick View
  </button>
</div>

          {/* Collection label */}
          <div className="absolute top-2 left-2 z-20 flex items-center gap-1">
            <span className="bg-z-ink text-z-paper px-2 py-1 text-[8px] font-mono font-bold uppercase tracking-wider">
              {collection_name || "Poster Theory"}
            </span>
          </div>

          {/* Layout badge */}
          {layout && layout !== "Single" && (
            <div className="absolute bottom-2 right-2 z-20">
              <span className="bg-yellow-300 text-black border border-black px-2 py-1 text-[8px] font-mono font-black uppercase tracking-wider">
                {layout}
              </span>
            </div>
          )}

          {/* Product number */}
          <span className="
            absolute top-2 right-2 z-10
            bg-yellow-300 text-black
            border border-black
            px-1.5 py-1
            font-mono text-[8px] font-black
          ">
            #{String(id).padStart(3, "0")}
          </span>
        </div>

        {/* PRODUCT INFORMATION */}
        <div className="flex flex-col pt-3 px-1">

          {/* Product title */}
          <Link to={`/product/${id}`} className="block">
            <h3 className="
              font-display font-bold
              text-xs sm:text-sm
              uppercase tracking-tight leading-tight
              text-z-ink line-clamp-2
              hover:text-z-muted transition-colors
              min-h-[2.5em]
            ">
              {title}
            </h3>
          </Link>

          {/* Yellow accent */}
          <div className="w-8 h-[3px] bg-yellow-300 mt-2 mb-3" />

          {/* Price and action */}
          <div className="flex items-center justify-between gap-2">

            <div className="min-w-0">
              <p className="font-display font-black text-sm sm:text-base text-z-ink leading-tight">
                {displayPrice != null
                  ? `₹${displayPrice}`
                  : "Price unavailable"}
              </p>

              {hasPromotionalPrice && (
                <p className="font-mono text-[10px] text-z-muted line-through mt-1">
                  ₹{promotionalPrice}
                </p>
              )}
            </div>

            {/* Add button */}
            <button
              type="button"
              onClick={openModal}
              className="
                shrink-0 flex items-center justify-center gap-1.5
                bg-z-ink text-z-paper
                border border-z-ink
                px-2.5 sm:px-3 py-2
                font-mono text-[8px] sm:text-[9px]
                font-bold uppercase tracking-wider
                hover:bg-yellow-300 hover:text-black
                hover:border-black
                transition-all duration-200
              "
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </motion.article>

      {/* PRODUCT MODAL */}
      <AnimatePresence>
        {modalProduct && (
          <ProductModal
            key="product-drawer"
            product={modalProduct}
            promotionSelection={promotionSelection}
            onClose={() => setModalProduct(null)}
            onProductSelect={(item) => setModalProduct(item)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
