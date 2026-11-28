const images = [
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30f?w=900",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900",
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900",
  "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900",
  "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900",
  "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=900",
  "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900",
  "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=900"
];

export function productImage(product, index = 0) {
  if (product?.image && !String(product.image).includes("placeholder")) {
    return product.image;
  }
  if (product?.imageUrl) return product.imageUrl;
  return images[index % images.length];
}
