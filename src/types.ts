export type ProductType = 'drink' | 'dessert';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  type: ProductType;
  image: string;
  isNew?: boolean;
  monthAdded: number;
}

export type CustomerStatus = 'entering' | 'ordering' | 'waiting' | 'dining' | 'leaving';

export interface Customer {
  id: string;
  type: 'student' | 'office' | 'influencer';
  status: CustomerStatus;
  order?: Order;
  satisfaction: number; // 0 to 100
  entryTime: number;
  tableId?: number;
}

export interface Order {
  id: string;
  customerId: string;
  items: Product[];
  totalPrice: number;
  status: 'pending' | 'preparing' | 'ready' | 'served';
  currentItemIndex: number; // Index of the item currently being prepared
  currentStepIndex: number; // 0, 1, or 2 (3 steps per item)
  stepProgress: number; // 0 to 100 for the current step
  prepStartTime?: number;
  prepEndTime?: number;
}

export const PRODUCT_STEPS = {
  drink: ['取粉', '萃取咖啡', '倒牛奶'],
  dessert: ['揉面', '烘烤', '取出']
};

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  level: number;
  maxLevel: number;
  baseCost: number;
  icon: string;
}

export interface GameState {
  day: number;
  month: number;
  time: number; // 0 to 300 (seconds)
  income: number;
  tips: number;
  totalSavings: number; // Money carried over across days
  isOperating: boolean;
  products: Product[];
  customers: Customer[];
  orders: Order[];
  tables: { id: number; occupiedBy?: string }[];
  upgrades: {
    coffeeMachine: number; // Level 1-5
    oven: number; // Level 1-5
    seating: number; // Level 1-5 (adds tables)
    decor: number; // Level 1-5 (boosts satisfaction/tips)
  };
}

export const UPGRADE_DATA = {
  coffeeMachine: {
    name: 'Pro Espresso Machine',
    description: 'Drastically speeds up drink preparation. 1-tap prep at max level!',
    baseCost: 50,
    icon: 'Coffee'
  },
  oven: {
    name: 'Turbo Oven',
    description: 'Drastically speeds up dessert preparation. 1-tap prep at max level!',
    baseCost: 60,
    icon: 'Cake'
  },
  seating: {
    name: 'Extra Tables',
    description: 'Increases customer capacity and patience.',
    baseCost: 80,
    icon: 'Users'
  },
  decor: {
    name: 'INS Decor',
    description: 'Boosts tips, satisfaction, and customer flow speed.',
    baseCost: 100,
    icon: 'Star'
  }
};

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'Classic Latte',
    description: 'Smooth espresso with silky steamed milk.',
    price: 5.5,
    type: 'drink',
    image: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=400&h=400&fit=crop',
    monthAdded: 1
  },
  {
    id: 'p2',
    name: 'Matcha Cake',
    description: 'Light and airy sponge with premium matcha.',
    price: 7.0,
    type: 'dessert',
    image: 'https://images.unsplash.com/photo-1515037893149-de7f840978e2?w=400&h=400&fit=crop',
    monthAdded: 1
  },
  {
    id: 'p3',
    name: 'Iced Americano',
    description: 'Bold espresso over ice for a refreshing kick.',
    price: 4.5,
    type: 'drink',
    image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=400&h=400&fit=crop',
    monthAdded: 1
  },
  {
    id: 'p4',
    name: 'Caramel Macchiato',
    description: 'Sweet caramel drizzle over creamy espresso.',
    price: 6.5,
    type: 'drink',
    image: 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=400&h=400&fit=crop',
    monthAdded: 1
  },
  {
    id: 'p5',
    name: 'Blueberry Muffin',
    description: 'Bursting with fresh berries and a crumbly top.',
    price: 4.0,
    type: 'dessert',
    image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&h=400&fit=crop',
    monthAdded: 1
  },
  {
    id: 'p6',
    name: 'Strawberry Croissant',
    description: 'Flaky pastry filled with fresh cream and berries.',
    price: 6.0,
    type: 'dessert',
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&h=400&fit=crop',
    monthAdded: 1
  },
  {
    id: 'p7',
    name: 'Cold Brew',
    description: 'Steeped for 24 hours for a smooth, rich finish.',
    price: 5.0,
    type: 'drink',
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&h=400&fit=crop',
    monthAdded: 1
  },
  {
    id: 'p8',
    name: 'Chocolate Lava Cake',
    description: 'Warm chocolate cake with a gooey center.',
    price: 8.5,
    type: 'dessert',
    image: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=400&h=400&fit=crop',
    monthAdded: 1
  }
];
