import React, { createContext, useContext, ReactNode } from 'react';
import { CartItem, Product } from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useLocalStorage<CartItem[]>('cart-items', []);

  // ✅ ensure items is always array
  const safeItems: CartItem[] = Array.isArray(items) ? items : [];

  const addToCart = (product: Product, quantity = 1) => {
    setItems(prev => {
      const prevItems = Array.isArray(prev) ? prev : [];
      const existingItem = prevItems.find(item => item.product.id === product.id);

      if (existingItem) {
        return prevItems.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      return [...prevItems, { id: Date.now().toString(), product, quantity }];
    });
  };

  const removeFromCart = (productId: string) => {
    setItems(prev => (Array.isArray(prev) ? prev.filter(item => item.product.id !== productId) : []));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems(prev =>
      Array.isArray(prev)
        ? prev.map(item =>
            item.product.id === productId ? { ...item, quantity } : item
          )
        : []
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  // ✅ safe reduce
  const total = safeItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const itemCount = safeItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items: safeItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        total,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
