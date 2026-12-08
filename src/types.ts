export type Language = 'fr' | 'en';

export type OrderStatus =
  | 'pending'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'picked_up'
  | 'cancelled';

export interface DeliveryZone {
  id: string;
  type: 'pickup' | 'delivery';
  nameFr: string;
  nameEn: string;
  areasFr: string;
  areasEn: string;
  etaFr: string;
  etaEn: string;
  price: number;
  active: boolean;
}

export type ProductCategory = 'lighting' | 'materials' | 'toys' | 'other';

export interface Product {
  id: string;
  nameEn: string;
  nameFr: string;
  category: ProductCategory;
  subcategory: string;
  price: number;
  unit: string;
  stock: number;
  inStock: boolean;
  isNew: boolean;
  badge?: string;
  image: string;
  descriptionEn: string;
  descriptionFr: string;
  specs?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  unit: string;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType?: 'pickup' | 'delivery';
  deliveryZoneId?: string;
  deliveryZoneName?: string;
  deliveryAddress?: string;
  pickupArea: string;
  pickupTime: string;
  notes?: string;
  items: OrderItem[];
  subtotal?: number;
  deliveryFee?: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}
