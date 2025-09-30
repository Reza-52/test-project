export interface Product {
  id: string;
  name: string;
  price: number;
  discount: number;
  images?: string[]; // Keep for backward compatibility
  description: string;
  category: string;
  stock: number;
  featured: boolean;
  selectedQuantity?: number;
  variations?: ProductVariation[];
}

export interface ProductVariation {
  id: string;
  color: string;
  colorCode: string; // Hex color code
  images: string[];
  sizes: ProductSize[];
}

export interface ProductSize {
  id: string;
  size: string; // S, M, L, XL, XXL, XXXL
  stock: number;
  priceAdjustment?: number; // Additional price for this size
}

export interface Category {
  id: string;
  name: string;
  createdAt: string;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // Optional for backward compatibility
  role: 'admin' | 'customer';
  createdAt: string;
}

export interface Order {
  id: string;
  userId: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
  shippingAddress: {
    name: string;
    address: string;
    city: string;
    postalCode: string;
    phone: string;
  };
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}