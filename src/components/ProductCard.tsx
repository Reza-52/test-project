import React from 'react';
import { ShoppingCart } from 'lucide-react';
import { Product, ProductVariation } from '../types';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';

interface ProductCardProps {
  product: Product;
  onProductClick: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
}

export function ProductCard({ product, onProductClick, onBuyNow }: ProductCardProps) {
  const { addToCart } = useCart();
  const { t } = useLanguage();

  const oldPrice =
    typeof product.price === 'number' && product.discount
      ? product.price / (1 - product.discount / 100)
      : 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    // For products with variations, redirect to product detail page
    if (product.variations && product.variations.length > 0) {
      onProductClick(product);
    } else {
      addToCart(product);
    }
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    // For products with variations, redirect to product detail page
    if (product.variations && product.variations.length > 0) {
      onProductClick(product);
    } else {
      onBuyNow?.(product);
    }
  };

  // Get the first available image (from variations or regular images)
  const getProductImage = () => {
    if (product.variations && product.variations.length > 0) {
      const firstVariation = product.variations[0];
      return firstVariation.images && firstVariation.images.length > 0
        ? firstVariation.images[0]
        : 'https://images.pexels.com/photos/298863/pexels-photo-298863.jpeg?auto=compress&cs=tinysrgb&w=400';
    }
    return product.images && product.images.length > 0
      ? product.images[0]
      : 'https://images.pexels.com/photos/298863/pexels-photo-298863.jpeg?auto=compress&cs=tinysrgb&w=400';
  };

  // Get total stock (for variations, sum all sizes)
  const getTotalStock = () => {
    if (product.variations && product.variations.length > 0) {
      return product.variations.reduce((total, variation) => {
        return total + variation.sizes.reduce((sizeTotal, size) => sizeTotal + size.stock, 0);
      }, 0);
    }
    return product.stock;
  };

  const productImage = getProductImage();
  const totalStock = getTotalStock();

  return (
    <div
      onClick={() => onProductClick(product)}
      className="bg-white rounded-lg shadow-md hover:shadow-xl transition-all cursor-pointer group w-full"
      itemScope
      itemType="https://schema.org/Product"
    >
      <div className="relative overflow-hidden">
        <img
          itemProp="image"
          src={productImage}
          alt={product.name || 'Product'}
          className="w-full aspect-square object-cover group-hover:scale-105 transition"
          onError={(e) => {
            e.currentTarget.src =
              'https://images.pexels.com/photos/298863/pexels-photo-298863.jpeg?auto=compress&cs=tinysrgb&w=400';
          }}
        />
        {product.featured && (
          <span className="absolute top-2 left-2 bg-orange-500 text-white px-2 py-1 text-xs font-medium rounded">
            Featured
          </span>
        )}
        {totalStock !== undefined && totalStock < 10 && totalStock > 0 && (
          <span className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 text-xs font-medium rounded">
            Low Stock
          </span>
        )}
        {totalStock === 0 && (
          <span className="absolute top-2 right-2 bg-gray-500 text-white px-2 py-1 text-xs font-medium rounded">
            Out of Stock
          </span>
        )}
      </div>
      <div className="p-2 sm:p-2">
        <h3 
          className="text-xs sm:text-sm font-semibold text-gray-900 mb-1 line-clamp-2 leading-tight"
          itemProp="name"
        >
          {product.name || 'Unnamed Product'}
        </h3>
        <div className="flex items-center space-x-2 mb-3" itemProp="offers" itemScope itemType="https://schema.org/Offer">
          <meta itemProp="priceCurrency" content="BDT" />
          <meta itemProp="availability" content={totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"} />
          <span className="flex items-center">
            <span className="text-base sm:text-lg font-semibold text-blue-600">৳</span>
            <span className="text-base sm:text-lg font-bold text-blue-600 ml-1" itemProp="price">
              {typeof product.price === 'number' ? Math.round(product.price) : '0'}
            </span>
          </span>

          {oldPrice > 0 && (
            <>
              <span className="flex items-center line-through text-gray-500">
                <span className="text-xs sm:text-sm font-medium">৳</span>
                <span className="text-xs sm:text-sm ml-1">{Math.round(oldPrice)}</span>
              </span>
              <span className="bg-red-500 text-white px-1 sm:px-2 py-1 text-xs font-bold rounded">
                -{product.discount}%
              </span>
            </>
          )}
        </div>
        <div className="hidden sm:flex space-x-1 sm:space-x-2">
          <button
            onClick={handleBuyNow}
            disabled={totalStock === 0}
            className={`flex-1 flex items-center justify-center px-2 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-medium ${
              totalStock === 0
                ? 'bg-gray-300 text-gray-500'
                : 'bg-orange-600 text-white hover:bg-orange-700'
            }`}
          >
            <span>
              {product.variations && product.variations.length > 0 
                ? 'Select Options' 
                : t('product.buyNow')
              }
            </span>
          </button>
          <button
            onClick={handleAddToCart}
            disabled={totalStock === 0}
            className={`flex-1 flex items-center justify-center px-2 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-medium ${
              totalStock === 0
                ? 'bg-gray-300 text-gray-500'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            <ShoppingCart className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">
              {product.variations && product.variations.length > 0 
                ? 'Options' 
                : t('product.addToCart').split(' ')[0]
              }
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
