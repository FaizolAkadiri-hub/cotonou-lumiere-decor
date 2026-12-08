export type Language = 'fr' | 'en';

export type PaymentTiming = 'pay_now' | 'pay_on_pickup';
export type PaymentMethod = 'mtn_momo' | 'moov_money' | 'celtiis_cash' | 'cash_at_pickup';
export type PaymentStatus = 'paid_pending_verification' | 'verified' | 'unpaid_on_pickup';

export interface PaymentAccounts {
  accountName: string;
  mtnMomo: string;
  moovMoney: string;
  celtiisCash: string;
}

export interface StoreInfo {
  name: string;
  address: string;
  phone: string;
  whatsapp: string;
  hours: string;
  paymentAccounts?: PaymentAccounts;
}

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

export type ProductCategory = 'lighting' | 'materials' | 'electrical' | 'tools' | 'toys' | 'other';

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
  paymentTiming?: PaymentTiming;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  paymentStatus?: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
}
