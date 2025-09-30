import React, { useState } from 'react';
import { ArrowLeft, ShoppingCart, Heart, Share2, Star, Truck, Shield, RotateCcw } from 'lucide-react';
import { Product, ProductVariation, ProductSize } from '../types';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { ProductStructuredData } from './StructuredData';

interface ProductDetailProps {
  product: Product;
  onBack: () => void;
}

export function ProductDetail({ product, onBack }: ProductDetailProps) {
  const { addToCart } = useCart();
  const { t } = useLanguage();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariation, setSelectedVariation] = useState<ProductVariation | null>(
    product.variations && product.variations.length > 0 ? product.variations[0] : null
  );
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);

  // Calculate old price based on discount
  const oldPrice = product.price / (1 - product.discount / 100);

  // Get images based on selected variation or default product images
  const getImages = () => {
    if (selectedVariation && selectedVariation.images.length > 0) {
      return selectedVariation.images;
    }
    if (product.images && product.images.length > 0) {
      return product.images;
    }
    return ['https://images.pexels.com/photos/298863/pexels-photo-298863.jpeg?auto=compress&cs=tinysrgb&w=400'];
  };

  const images = getImages();

  // Get current price (base price + size adjustment)
  const getCurrentPrice = () => {
    let price = product.price;
    if (selectedSize && selectedSize.priceAdjustment) {
      price += selectedSize.priceAdjustment;
    }
    return price;
  };

  // Get available stock
  const getAvailableStock = () => {
    if (selectedSize) {
      return selectedSize.stock;
    }
    if (selectedVariation) {
      return selectedVariation.sizes.reduce((total, size) => total + size.stock, 0);
    }
    return product.stock;
  };

  const currentPrice = getCurrentPrice();
  const currentOldPrice = currentPrice / (1 - product.discount / 100);
  const availableStock = getAvailableStock();

  // Handle variation change
  const handleVariationChange = (variation: ProductVariation) => {
    setSelectedVariation(variation);
    setSelectedSize(null); // Reset size selection
    setSelectedImage(0); // Reset to first image of new variation
  };

  // Handle size change
  const handleSizeChange = (size: ProductSize) => {
    setSelectedSize(size);
  };

  const handleAddToCart = () => {
    if (product.variations && product.variations.length > 0) {
      if (!selectedVariation || !selectedSize) {
        alert('Please select color and size');
        return;
      }
      if (selectedSize.stock < quantity) {
        alert('Not enough stock available');
        return;
      }
    }
    
    const productToAdd = {
      ...product,
      price: currentPrice,
      selectedVariation: selectedVariation?.id,
      selectedSize: selectedSize?.id,
      variationDetails: selectedVariation ? {
        color: selectedVariation.color,
        size: selectedSize?.size
      } : undefined
    };
    
    addToCart(productToAdd, quantity);
  };

  const handleBuyNow = () => {
    if (product.variations && product.variations.length > 0) {
      if (!selectedVariation || !selectedSize) {
        alert('Please select color and size');
        return;
      }
      if (selectedSize.stock < quantity) {
        alert('Not enough stock available');
        return;
      }
    }
    
    const productWithQuantity = { 
      ...product, 
      selectedQuantity: quantity,
      price: currentPrice,
      selectedVariation: selectedVariation?.id,
      selectedSize: selectedSize?.id,
      variationDetails: selectedVariation ? {
        color: selectedVariation.color,
        size: selectedSize?.size
      } : undefined
    };
    window.dispatchEvent(new CustomEvent('buyNow', { detail: productWithQuantity }));
  };

  // Update quantity limits based on available stock
  const maxQuantity = Math.min(availableStock, 10); // Limit to 10 or available stock

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <ProductStructuredData product={product} />
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="h-5 w-5" />
        <span>{t('common.backToProducts')}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Product Images */}
        <div className="space-y-4">
          <div className="aspect-square rounded-lg overflow-hidden bg-gray-100">
            {images[selectedImage]?.includes('youtube.com') || images[selectedImage]?.includes('youtu.be') ? (
              <iframe
                src={images[selectedImage]}
                className="w-full h-full"
                frameBorder="0"
                allowFullScreen
              />
            ) : (
              <img
                src={images[selectedImage]}
                alt={product.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'https://images.pexels.com/photos/298863/pexels-photo-298863.jpeg?auto=compress&cs=tinysrgb&w=400';
                }}
              />
            )}
          </div>
          <div className={`grid gap-2 ${images.length <= 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
            {images.map((image, index) => (
              <button
                key={index}
                onClick={() => setSelectedImage(index)}
                className={`aspect-square rounded-lg overflow-hidden border-2 ${
                  selectedImage === index ? 'border-blue-600' : 'border-gray-200'
                }`}
              >
                {image?.includes('youtube.com') || image?.includes('youtu.be') ? (
                  <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                    <span className="text-xs text-gray-600">Video</span>
                  </div>
                ) : (
                  <img
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.pexels.com/photos/298863/pexels-photo-298863.jpeg?auto=compress&cs=tinysrgb&w=400';
                    }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
            <div className="flex items-center space-x-3 mb-4">
              <span className="text-4xl font-bold text-blue-600">
                <strong>৳</strong>{Math.round(currentPrice)}
              </span>
              <span className="text-2xl text-gray-500 line-through">
                <strong>৳</strong>{Math.round(currentOldPrice)}
              </span>
              <span className="bg-red-500 text-white px-3 py-1 text-sm font-bold rounded">
                -{product.discount}% OFF
              </span>
            </div>
          </div>

          {/* Color Variations */}
          {product.variations && product.variations.length > 0 && (
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Color</h3>
              <div className="flex flex-wrap gap-3">
                {product.variations.map((variation) => (
                  <button
                    key={variation.id}
                    onClick={() => handleVariationChange(variation)}
                    className={`flex items-center space-x-2 px-4 py-2 border rounded-lg transition-colors ${
                      selectedVariation?.id === variation.id
                        ? 'border-blue-600 bg-blue-50 text-blue-600'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div
                      className="w-4 h-4 rounded-full border border-gray-300"
                      style={{ backgroundColor: variation.colorCode }}
                    />
                    <span className="text-sm font-medium">{variation.color}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selection */}
          {selectedVariation && (
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Size</h3>
              <div className="grid grid-cols-3 gap-3">
                {selectedVariation.sizes.map((size) => (
                  <button
                    key={size.id}
                    onClick={() => handleSizeChange(size)}
                    disabled={size.stock === 0}
                    className={`px-4 py-3 text-sm font-medium border rounded-lg transition-colors ${
                      selectedSize?.id === size.id
                        ? 'border-blue-600 bg-blue-50 text-blue-600'
                        : size.stock === 0
                        ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="text-center">
                      <div>{size.size}</div>
                      {size.priceAdjustment !== 0 && (
                        <div className="text-xs text-gray-500">
                          {size.priceAdjustment > 0 ? '+' : ''}৳{size.priceAdjustment}
                        </div>
                      )}
                      <div className="text-xs text-gray-500">
                        {size.stock > 0 ? `${size.stock} left` : 'Out of stock'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-gray-200 pt-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-gray-900">{t('product.quantity')}</span>
              {availableStock > 0 && (
                <span className="text-sm text-gray-500">
                  {availableStock} available
                </span>
              )}
            </div>
            
            <div className="flex items-center space-x-4 mb-6">
              <div className="flex items-center border border-gray-300 rounded-lg">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-2 text-gray-600 hover:text-gray-900"
                >
                  -
                </button>
                <span className="px-4 py-2 border-x border-gray-300">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                  className="px-3 py-2 text-gray-600 hover:text-gray-900"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2">
              <button
                onClick={handleBuyNow}
                disabled={availableStock === 0 || (product.variations && (!selectedVariation || !selectedSize))}
                className={`col-span-3 flex items-center justify-center py-3 px-4 rounded-lg font-medium transition-colors ${
                  availableStock === 0 || (product.variations && (!selectedVariation || !selectedSize))
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-orange-600 text-white hover:bg-orange-700'
                }`}
              >
                <span>{t('product.buyNow')}</span>
              </button>
              <button
                onClick={handleAddToCart}
                disabled={availableStock === 0 || (product.variations && (!selectedVariation || !selectedSize))}
                className={`col-span-3 flex items-center justify-center space-x-1 py-3 px-4 rounded-lg font-medium transition-colors ${
                  availableStock === 0 || (product.variations && (!selectedVariation || !selectedSize))
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                <ShoppingCart className="h-5 w-5" />
                <span className="hidden sm:inline">{t('product.addToCart')}</span>
                <span className="sm:hidden">Add</span>
              </button>
              <button className="col-span-1 flex items-center justify-center py-3 px-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                <Share2 className="h-5 w-5" />
              </button>
            </div>
            
            {/* Selection Status */}
            {product.variations && product.variations.length > 0 && (
              <div className="mt-4 text-sm text-gray-600">
                {!selectedVariation && <p>Please select a color</p>}
                {selectedVariation && !selectedSize && <p>Please select a size</p>}
                {selectedVariation && selectedSize && (
                  <p className="text-green-600">
                    Selected: {selectedVariation.color} - {selectedSize.size}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Product Features */}
          <div className="border-t border-gray-200 pt-6">
            <div className="grid grid-cols-1 gap-4">
              <div className="flex items-center space-x-3">
                <Truck className="h-5 w-5 text-green-600" />
                <span className="text-sm text-gray-700">{t('common.freeShipping')}</span>
              </div>
              <div className="flex items-center space-x-3">
                <Shield className="h-5 w-5 text-blue-600" />
                <span className="text-sm text-gray-700">{t('common.warranty')}</span>
              </div>
              <div className="flex items-center space-x-3">
                <RotateCcw className="h-5 w-5 text-orange-600" />
                <span className="text-sm text-gray-700">{t('common.returnPolicy')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Description - Moved to bottom */}
      <div className="mt-16 max-w-4xl mx-auto">
        <div className="border-t border-gray-200 pt-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">{t('product.description')}</h3>
          <div className="prose prose-lg max-w-none">
            <div 
              className="text-gray-700 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: product.description }}
              style={{ whiteSpace: 'pre-wrap' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
