/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Coffee, 
  Cake, 
  Users, 
  DollarSign, 
  Clock, 
  Plus, 
  ChevronRight, 
  Star, 
  CheckCircle2, 
  Store,
  ChefHat,
  UtensilsCrossed,
  Image as ImageIcon,
  X,
  Flame,
  Milk,
  Waves,
  Zap,
  Wind
} from 'lucide-react';
import { 
  Product, 
  Customer, 
  Order, 
  GameState, 
  INITIAL_PRODUCTS, 
  CustomerStatus,
  UPGRADE_DATA,
  PRODUCT_STEPS
} from './types';
import { generateProductDescription } from './services/geminiService';

const DAY_DURATION = 180; // 3 minutes per day
const MONTH_DAYS = 3;

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    day: 1,
    month: 1,
    time: 0,
    income: 0,
    tips: 0,
    totalSavings: 0,
    isOperating: false,
    products: INITIAL_PRODUCTS,
    customers: [],
    orders: [],
    tables: Array.from({ length: 4 }, (_, i) => ({ id: i + 1 })),
    upgrades: {
      coffeeMachine: 1,
      oven: 1,
      seating: 1,
      decor: 1
    }
  });

  const [showNewProductModal, setShowNewProductModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showDayEndModal, setShowDayEndModal] = useState(false);
  const [lastDayStats, setLastDayStats] = useState({ income: 0, tips: 0, customers: 0 });
  const [activeDrinkOrderId, setActiveDrinkOrderId] = useState<string | null>(null);
  const [activeDessertOrderId, setActiveDessertOrderId] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Start/Stop Operation
  const toggleOperation = () => {
    if (gameState.isOperating) {
      endDay();
    } else {
      startDay();
    }
  };

  const startDay = () => {
    setGameState(prev => ({
      ...prev,
      time: 0,
      isOperating: true,
      customers: [],
      orders: [],
      income: 0,
      tips: 0,
      tables: Array.from({ length: 4 + (prev.upgrades.seating - 1) * 2 }, (_, i) => ({ id: i + 1 }))
    }));
  };

  const endDay = () => {
    setGameState(prev => {
      const dailyTotal = prev.income + prev.tips;
      setLastDayStats({
        income: prev.income,
        tips: prev.tips,
        customers: prev.customers.length
      });
      return { 
        ...prev, 
        isOperating: false,
        totalSavings: prev.totalSavings + dailyTotal 
      };
    });
    setShowDayEndModal(true);
  };

  // Game Loop
  useEffect(() => {
    if (gameState.isOperating) {
      timerRef.current = setInterval(() => {
        setGameState(prev => {
          if (prev.time >= DAY_DURATION) {
            clearInterval(timerRef.current!);
            return { ...prev, isOperating: false };
          }

          const newTime = prev.time + 1;
          let newCustomers = [...prev.customers];
          let newOrders = [...prev.orders];
          let newTables = [...prev.tables];
          let newIncome = prev.income;
          let newTips = prev.tips;

          // 1. Generate Customers
          const spawnRate = Math.max(2, 12 - (prev.upgrades.decor - 1) * 2.5);
          const maxCustomers = 10 + prev.upgrades.seating * 5;
          if (newTime % Math.floor(spawnRate) === 0 && newCustomers.length < maxCustomers) {
            const customerTypes: Customer['type'][] = ['student', 'office', 'influencer'];
            const newCustomer: Customer = {
              id: `c-${Date.now()}`,
              type: customerTypes[Math.floor(Math.random() * customerTypes.length)],
              status: 'entering',
              satisfaction: 100,
              entryTime: newTime
            };
            newCustomers.push(newCustomer);
          }

          // 2. Process Customer Transitions
          newCustomers = newCustomers.map(customer => {
            // Entering -> Ordering
            if (customer.status === 'entering') {
              return { ...customer, status: 'ordering' };
            }

            // Ordering -> Waiting (Create Order)
            if (customer.status === 'ordering') {
              const orderItems = [];
              const itemCount = Math.random() > 0.7 ? 2 : 1;
              for (let i = 0; i < itemCount; i++) {
                orderItems.push(prev.products[Math.floor(Math.random() * prev.products.length)]);
              }

              const totalPrice = orderItems.reduce((sum, item) => sum + item.price, 0);
              const newOrder: Order = {
                id: `o-${customer.id}`,
                customerId: customer.id,
                items: orderItems,
                totalPrice,
                status: 'pending',
                currentItemIndex: 0,
                currentStepIndex: 0,
                stepProgress: 0
              };
              newOrders.push(newOrder);
              newIncome += totalPrice;

              return { ...customer, status: 'waiting', order: newOrder };
            }

            // Waiting -> Dining (Check if order is ready)
            if (customer.status === 'waiting') {
              const order = newOrders.find(o => o.customerId === customer.id);
              if (order?.status === 'ready') {
                // Find empty table
                const emptyTable = newTables.find(t => !t.occupiedBy);
                if (emptyTable) {
                  newTables = newTables.map(t => t.id === emptyTable.id ? { ...t, occupiedBy: customer.id } : t);
                  
                  // Update order to served
                  newOrders = newOrders.map(o => o.customerId === customer.id ? { ...o, status: 'served' } : o);

                  return { ...customer, status: 'dining', tableId: emptyTable.id };
                }
              }
              // Decrease satisfaction over time
              const waitTime = newTime - customer.entryTime;
              const patience = 40 + (prev.upgrades.seating - 1) * 15 + (prev.upgrades.decor - 1) * 10;
              if (waitTime > patience) {
                return { ...customer, satisfaction: Math.max(0, customer.satisfaction - 0.2) };
              }
            }

            // Dining -> Leaving
            if (customer.status === 'dining') {
              const order = newOrders.find(o => o.customerId === customer.id);
              if (order?.status === 'served') {
                // Faster dining with better decor/vibe
                const leaveChance = 0.05 + (prev.upgrades.decor - 1) * 0.03;
                if (Math.random() < leaveChance) {
                  // Calculate Tip - much better with decor
                  if (customer.satisfaction > 50) {
                    const baseTipPercent = 0.1 + (prev.upgrades.decor - 1) * 0.08;
                    const tipAmount = order.totalPrice * (baseTipPercent + Math.random() * 0.15);
                    newTips += tipAmount;
                  }
                  
                  // Free table
                  newTables = newTables.map(t => t.occupiedBy === customer.id ? { ...t, occupiedBy: undefined } : t);
                  return { ...customer, status: 'leaving' };
                }
              }
            }

            return customer;
          });

          // 3. Orders remain in pending/preparing until manually progressed
          newOrders = newOrders.map(order => {
            if (order.status === 'pending' && (order.id === activeDrinkOrderId || order.id === activeDessertOrderId)) {
              return { ...order, status: 'preparing', prepStartTime: newTime };
            }
            return order;
          });

          // 4. Cleanup Leaving Customers
          newCustomers = newCustomers.filter(c => c.status !== 'leaving');

          return {
            ...prev,
            time: newTime,
            customers: newCustomers,
            orders: newOrders,
            tables: newTables,
            income: newIncome,
            tips: newTips
          };
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState.isOperating]);

  // Handle Day End Logic
  useEffect(() => {
    if (gameState.time >= DAY_DURATION && gameState.isOperating) {
      endDay();
    }
  }, [gameState.time, gameState.isOperating]);

  const handleUpgrade = (type: keyof GameState['upgrades']) => {
    const currentLevel = gameState.upgrades[type];
    const cost = UPGRADE_DATA[type].baseCost * currentLevel;
    
    if (gameState.totalSavings >= cost && currentLevel < 5) {
      setGameState(prev => ({
        ...prev,
        totalSavings: prev.totalSavings - cost,
        upgrades: {
          ...prev.upgrades,
          [type]: currentLevel + 1
        }
      }));
    }
  };

  const handlePrepareOrder = (orderId: string, stationType: 'drink' | 'dessert') => {
    if (!gameState.isOperating) return;
    
    setGameState(prev => {
      const order = prev.orders.find(o => o.id === orderId);
      if (!order || order.status === 'ready' || order.status === 'served') return prev;

      const currentItem = order.items[order.currentItemIndex];
      if (currentItem.type !== stationType) return prev;

      const type = currentItem.type;
      
      // Progress increment based on upgrades - significantly faster with upgrades
      const drinkBonus = type === 'drink' ? (prev.upgrades.coffeeMachine - 1) * 25 : 0;
      const dessertBonus = type === 'dessert' ? (prev.upgrades.oven - 1) * 25 : 0;
      const increment = 25 + drinkBonus + dessertBonus;

      let newStepProgress = order.stepProgress + increment;
      let newStepIndex = order.currentStepIndex;
      let newItemIndex = order.currentItemIndex;
      let newStatus = order.status;

      if (newStepProgress >= 100) {
        newStepProgress = 0;
        newStepIndex += 1;
        
        if (newStepIndex >= 3) {
          newStepIndex = 0;
          newItemIndex += 1;
          
          if (newItemIndex >= order.items.length) {
            newStatus = 'ready';
          }
        }
      }

      return {
        ...prev,
        orders: prev.orders.map(o => 
          o.id === orderId 
            ? { 
                ...o, 
                stepProgress: newStepProgress, 
                currentStepIndex: newStepIndex,
                currentItemIndex: newItemIndex,
                status: newStatus === 'ready' ? 'ready' : 'preparing', 
                prepEndTime: newStatus === 'ready' ? prev.time : o.prepEndTime 
              } 
            : o
        )
      };
    });

    if (stationType === 'drink') {
      setActiveDrinkOrderId(orderId);
    } else {
      setActiveDessertOrderId(orderId);
    }
  };

  const handleNextDay = () => {
    setShowDayEndModal(false);
    setGameState(prev => {
      const nextDay = prev.day + 1;
      const nextMonth = Math.ceil(nextDay / MONTH_DAYS);
      return {
        ...prev,
        day: nextDay,
        month: nextMonth,
        time: 0,
        customers: [],
        orders: [],
        income: 0,
        tips: 0
      };
    });
  };

  const addNewProduct = async (name: string, price: number, type: 'drink' | 'dessert', image: string) => {
    const description = await generateProductDescription(name);
    const newProduct: Product = {
      id: `p-${Date.now()}`,
      name,
      description,
      price,
      type,
      image,
      isNew: true,
      monthAdded: gameState.month
    };
    setGameState(prev => ({
      ...prev,
      products: [newProduct, ...prev.products]
    }));
    setShowNewProductModal(false);
  };

  const getUpgradeIcon = (iconName: string) => {
    switch (iconName) {
      case 'Coffee': return <Coffee size={20} />;
      case 'Cake': return <Cake size={20} />;
      case 'Users': return <Users size={20} />;
      case 'Star': return <Star size={20} />;
      default: return <Plus size={20} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-coffee-cream">
      {/* Header */}
      <header className="h-20 bg-white border-b border-coffee-latte/30 px-8 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <Store className="text-coffee-wood" size={24} />
            <h1 className="font-serif text-xl font-bold tracking-tight">INS COFFEE</h1>
          </div>
          <div className="flex items-center gap-6 text-sm font-medium text-coffee-ink/60">
            <div className="flex items-center gap-2 bg-coffee-latte/20 px-3 py-1 rounded-full">
              <Clock size={16} />
              <span>Day {gameState.day} · Month {gameState.month}</span>
            </div>
            <div className="flex items-center gap-2 bg-green-50 px-3 py-1 rounded-full text-green-700">
              <DollarSign size={16} />
              <span>Savings: ${gameState.totalSavings.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowUpgradeModal(true)}
            className="ins-button-outline flex items-center gap-2"
          >
            <ChefHat size={18} />
            Upgrade Shop
          </button>
          <div className="h-8 w-[1px] bg-coffee-latte/30 mx-2" />
          <div className="flex flex-col items-end mr-4">
            <span className="text-xs uppercase tracking-widest text-coffee-ink/40 font-bold">Daily Revenue</span>
            <div className="flex items-center gap-1 text-xl font-bold text-coffee-wood">
              <DollarSign size={20} />
              <span>{(gameState.income + gameState.tips).toFixed(2)}</span>
            </div>
          </div>
          <button 
            onClick={toggleOperation}
            className={`ins-button ${gameState.isOperating ? 'bg-red-500 hover:bg-red-600' : ''}`}
          >
            {gameState.isOperating ? 'Close Shop' : 'Start Day'}
          </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 p-8 grid grid-cols-12 gap-8 max-w-[1600px] mx-auto w-full">
        
        {/* Left: Shop Floor Visualization */}
        <div className="col-span-8 flex flex-col gap-8">
          <div className="ins-card flex-1 relative p-8 bg-[#FDFBF7] border-2 border-dashed border-coffee-latte/50">
            <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#8B5E3C 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
            
            {/* Shop Layout */}
            <div className="grid grid-cols-3 grid-rows-3 h-full gap-4">
              {/* Cashier Area */}
              <div className="col-span-1 row-span-1 border border-coffee-latte/30 rounded-xl p-4 bg-white/50 flex flex-col items-center justify-center gap-2">
                <div className="w-12 h-12 rounded-full bg-coffee-latte/20 flex items-center justify-center text-coffee-wood">
                  <DollarSign size={24} />
                </div>
                <span className="text-xs font-bold uppercase tracking-tighter text-coffee-ink/40">Cashier</span>
                <div className="flex gap-1">
                  {gameState.customers.filter(c => c.status === 'ordering').map(c => (
                    <motion.div 
                      key={c.id}
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      className="w-4 h-4 rounded-full bg-coffee-accent"
                    />
                  ))}
                </div>
              </div>
              {/* Prep Area */}
              <div className="col-span-2 row-span-1 border border-coffee-latte/30 rounded-xl p-4 bg-white/50 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-tighter text-coffee-ink/40">Manual Preparation Stations</span>
                  <div className="flex gap-2">
                    <ChefHat size={16} className="text-coffee-wood" />
                    <UtensilsCrossed size={16} className="text-coffee-wood" />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 h-full">
                  {/* Coffee Station */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-coffee-wood uppercase">
                      <Coffee size={12} />
                      Coffee Station
                    </div>
                    <div className="flex-1 bg-white rounded-xl border border-coffee-latte/20 p-3 relative overflow-hidden">
                      {activeDrinkOrderId ? (
                        (() => {
                          const activeOrder = gameState.orders.find(o => o.id === activeDrinkOrderId);
                          const currentItem = activeOrder?.items[activeOrder.currentItemIndex];
                          
                          if (!activeOrder || activeOrder.status === 'ready' || activeOrder.status === 'served' || currentItem?.type !== 'drink') {
                            return <div className="h-full flex items-center justify-center text-[10px] text-coffee-ink/20 italic text-center">Select a coffee order</div>;
                          }

                          const steps = PRODUCT_STEPS.drink;
                          const currentStepName = steps[activeOrder.currentStepIndex];

                          return (
                            <div className="h-full flex flex-col gap-2">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 border border-coffee-latte/10">
                                  <img src={currentItem.image} alt={currentItem.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-[10px] font-bold text-coffee-wood truncate">{currentItem.name}</div>
                                  <div className="text-[8px] text-coffee-ink/40 uppercase font-bold">Step {activeOrder.currentStepIndex + 1}/3</div>
                                </div>
                              </div>
                              
                              <div className="flex-1 flex items-center justify-center relative">
                                <div className="absolute inset-0 opacity-10 pointer-events-none">
                                  <img src={currentItem.image} alt="" className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                                </div>
                                <AnimatePresence mode="wait">
                                  <motion.div 
                                    key={`drink-anim-${activeOrder.currentStepIndex}`}
                                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                                    className="flex flex-col items-center z-10"
                                  >
                                    {activeOrder.currentStepIndex === 0 && <Zap className="text-coffee-wood animate-pulse" size={32} />}
                                    {activeOrder.currentStepIndex === 1 && <Coffee className="text-coffee-wood" size={32} />}
                                    {activeOrder.currentStepIndex === 2 && <Milk className="text-blue-200" size={32} fill="currentColor" />}
                                  </motion.div>
                                </AnimatePresence>
                              </div>

                              <div className="flex gap-0.5">
                                {steps.map((_, i) => (
                                  <div key={i} className="flex-1 h-1 rounded-full bg-coffee-latte/10 overflow-hidden">
                                    <div 
                                      className={`h-full transition-all duration-300 ${i < activeOrder.currentStepIndex ? 'bg-green-500' : i === activeOrder.currentStepIndex ? 'bg-coffee-wood' : 'bg-transparent'}`}
                                      style={{ width: i === activeOrder.currentStepIndex ? `${activeOrder.stepProgress}%` : i < activeOrder.currentStepIndex ? '100%' : '0%' }}
                                    />
                                  </div>
                                ))}
                              </div>

                              <button 
                                onClick={() => handlePrepareOrder(activeDrinkOrderId, 'drink')}
                                className="w-full py-2 rounded-lg bg-coffee-wood text-white font-bold text-[10px] uppercase shadow-sm active:scale-95 transition-transform"
                              >
                                TAP!
                              </button>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="h-full flex items-center justify-center text-[10px] text-coffee-ink/20 italic text-center">Select a coffee order</div>
                      )}
                    </div>
                  </div>

                  {/* Bakery Station */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-coffee-accent uppercase">
                      <Cake size={12} />
                      Bakery Station
                    </div>
                    <div className="flex-1 bg-white rounded-xl border border-coffee-latte/20 p-3 relative overflow-hidden">
                      {activeDessertOrderId ? (
                        (() => {
                          const activeOrder = gameState.orders.find(o => o.id === activeDessertOrderId);
                          const currentItem = activeOrder?.items[activeOrder.currentItemIndex];
                          
                          if (!activeOrder || activeOrder.status === 'ready' || activeOrder.status === 'served' || currentItem?.type !== 'dessert') {
                            return <div className="h-full flex items-center justify-center text-[10px] text-coffee-ink/20 italic text-center">Select a bakery order</div>;
                          }

                          const steps = PRODUCT_STEPS.dessert;
                          const currentStepName = steps[activeOrder.currentStepIndex];

                          return (
                            <div className="h-full flex flex-col gap-2">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 border border-coffee-latte/10">
                                  <img src={currentItem.image} alt={currentItem.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-[10px] font-bold text-coffee-accent truncate">{currentItem.name}</div>
                                  <div className="text-[8px] text-coffee-ink/40 uppercase font-bold">Step {activeOrder.currentStepIndex + 1}/3</div>
                                </div>
                              </div>
                              
                              <div className="flex-1 flex items-center justify-center relative">
                                <div className="absolute inset-0 opacity-10 pointer-events-none">
                                  <img src={currentItem.image} alt="" className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                                </div>
                                <AnimatePresence mode="wait">
                                  <motion.div 
                                    key={`dessert-anim-${activeOrder.currentStepIndex}`}
                                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                                    className="flex flex-col items-center z-10"
                                  >
                                    {activeOrder.currentStepIndex === 0 && <div className="w-10 h-8 bg-orange-100 rounded-full border-2 border-orange-200" />}
                                    {activeOrder.currentStepIndex === 1 && <Flame className="text-orange-500" size={32} />}
                                    {activeOrder.currentStepIndex === 2 && <Cake className="text-orange-400" size={32} />}
                                  </motion.div>
                                </AnimatePresence>
                              </div>

                              <div className="flex gap-0.5">
                                {steps.map((_, i) => (
                                  <div key={i} className="flex-1 h-1 rounded-full bg-coffee-latte/10 overflow-hidden">
                                    <div 
                                      className={`h-full transition-all duration-300 ${i < activeOrder.currentStepIndex ? 'bg-green-500' : i === activeOrder.currentStepIndex ? 'bg-coffee-accent' : 'bg-transparent'}`}
                                      style={{ width: i === activeOrder.currentStepIndex ? `${activeOrder.stepProgress}%` : i < activeOrder.currentStepIndex ? '100%' : '0%' }}
                                    />
                                  </div>
                                ))}
                              </div>

                              <button 
                                onClick={() => handlePrepareOrder(activeDessertOrderId, 'dessert')}
                                className="w-full py-2 rounded-lg bg-coffee-accent text-white font-bold text-[10px] uppercase shadow-sm active:scale-95 transition-transform"
                              >
                                TAP!
                              </button>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="h-full flex items-center justify-center text-[10px] text-coffee-ink/20 italic text-center">Select a bakery order</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>


              {/* Dining Area */}
              <div className="col-span-3 row-span-2 grid grid-cols-3 gap-4 mt-4">
                {gameState.tables.map(table => (
                  <div key={table.id} className="border border-coffee-latte/30 rounded-2xl bg-white/40 flex flex-col items-center justify-center gap-3 relative overflow-hidden group">
                    <div className="w-16 h-16 rounded-full border-4 border-coffee-latte/20 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-coffee-latte/10" />
                    </div>
                    <span className="text-[10px] font-bold text-coffee-ink/30 uppercase">Table {table.id}</span>
                    
                    <AnimatePresence>
                      {table.occupiedBy && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          className="absolute inset-0 bg-coffee-wood/5 flex flex-col items-center justify-center gap-2"
                        >
                          <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center overflow-hidden border-2 border-coffee-wood/20">
                            <Users size={20} className="text-coffee-wood" />
                          </div>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 3 }).map((_, i) => (
                              <Star 
                                key={i} 
                                size={10} 
                                className={i < (gameState.customers.find(c => c.id === table.occupiedBy)?.satisfaction || 0) / 33 ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} 
                              />
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </div>

            {/* Floating Progress Bar */}
            {gameState.isOperating && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-64 h-2 bg-coffee-latte/20 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-coffee-wood"
                  initial={{ width: 0 }}
                  animate={{ width: `${(gameState.time / DAY_DURATION) * 100}%` }}
                />
              </div>
            )}
          </div>

          {/* Menu Preview */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UtensilsCrossed size={20} className="text-coffee-wood" />
                <h2 className="font-serif text-lg font-bold">Menu Highlights</h2>
              </div>
              <button 
                onClick={() => setShowNewProductModal(true)}
                className="flex items-center gap-2 text-sm font-bold text-coffee-wood hover:text-coffee-ink transition-colors bg-white px-4 py-2 rounded-xl border border-coffee-latte/30 shadow-sm"
              >
                <Plus size={18} />
                <span>Launch New Product</span>
              </button>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {gameState.products.map(product => (
                <div key={product.id} className="ins-card min-w-[240px] flex-shrink-0 group overflow-hidden">
                  <div className="h-40 overflow-hidden relative">
                    <img 
                      src={product.image} 
                      alt={product.name} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    {product.isNew && (
                      <div className="absolute top-3 left-3 bg-coffee-accent text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">
                        New Arrival
                      </div>
                    )}
                    <div className="absolute bottom-3 left-3 right-3 translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <p className="text-[10px] text-white/90 line-clamp-2 leading-tight">
                        {product.description}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm leading-tight">{product.name}</h3>
                      <span className="font-bold text-coffee-wood text-sm flex-shrink-0">${product.price.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                        product.type === 'drink' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'
                      }`}>
                        {product.type}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Order Queue & Stats */}
        <div className="col-span-4 flex flex-col gap-6">
          <div className="ins-card p-6 bg-white">
            <h2 className="font-serif text-lg font-bold mb-4 flex items-center gap-2">
              <UtensilsCrossed size={20} className="text-coffee-wood" />
              Active Orders
            </h2>
            <div className="flex flex-col gap-3 max-h-[500px] overflow-y-auto pr-2">
              <AnimatePresence mode="popLayout">
                {gameState.orders.filter(o => o.status !== 'served').map(order => (
                  <motion.div 
                    key={order.id}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="p-4 rounded-xl border border-coffee-latte/20 bg-coffee-cream/30 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-coffee-ink/40 uppercase">Order #{order.id.slice(-4)}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        order.status === 'ready' ? 'bg-green-100 text-green-600' : 
                        order.status === 'preparing' ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3 text-sm">
                          <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 border border-coffee-latte/10">
                            <img 
                              src={item.image} 
                              alt={item.name} 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="flex-1 flex items-center justify-between">
                            <span className="font-medium">{item.name}</span>
                            <span className="text-coffee-ink/40">${item.price.toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-coffee-latte/10 flex items-center justify-between gap-4">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase text-coffee-ink/30">Total</span>
                        <span className="font-bold text-coffee-wood text-sm">${order.totalPrice.toFixed(2)}</span>
                      </div>
                      {order.status !== 'ready' && (
                        <button 
                          onClick={() => {
                            const currentItem = order.items[order.currentItemIndex];
                            handlePrepareOrder(order.id, currentItem.type);
                          }}
                          className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                            activeDrinkOrderId === order.id || activeDessertOrderId === order.id
                              ? 'bg-coffee-ink text-white' 
                              : 'bg-coffee-wood text-white hover:bg-coffee-ink'
                          }`}
                        >
                          {activeDrinkOrderId === order.id || activeDessertOrderId === order.id ? 'Preparing...' : 'Start Prep'}
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {gameState.orders.filter(o => o.status !== 'served').length === 0 && (
                <div className="py-12 flex flex-col items-center justify-center text-coffee-ink/20 gap-2">
                  <Coffee size={32} />
                  <p className="text-sm italic">Waiting for customers...</p>
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="ins-card p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-coffee-ink/40 uppercase">Tips Earned</span>
              <span className="text-lg font-bold text-green-600">${gameState.tips.toFixed(2)}</span>
            </div>
            <div className="ins-card p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-coffee-ink/40 uppercase">Satisfaction</span>
              <div className="flex items-center gap-1">
                <span className="text-lg font-bold">
                  {gameState.customers.length > 0 
                    ? Math.round(gameState.customers.reduce((s, c) => s + c.satisfaction, 0) / gameState.customers.length)
                    : 100}%
                </span>
                <Star size={14} className="fill-yellow-400 text-yellow-400" />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* New Product Modal */}
      <AnimatePresence>
        {showNewProductModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-coffee-ink/40 backdrop-blur-sm"
              onClick={() => setShowNewProductModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
            >
              <button 
                onClick={() => setShowNewProductModal(false)}
                className="absolute top-6 right-6 text-coffee-ink/20 hover:text-coffee-ink transition-colors"
              >
                <X size={24} />
              </button>
              
              <h2 className="font-serif text-2xl font-bold mb-6">Launch New Product</h2>
              
              <form className="flex flex-col gap-5" onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                addNewProduct(
                  formData.get('name') as string,
                  parseFloat(formData.get('price') as string),
                  formData.get('type') as 'drink' | 'dessert',
                  formData.get('image') as string || 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop'
                );
              }}>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-coffee-ink/40">Product Name</label>
                  <input 
                    name="name" required
                    className="w-full px-4 py-3 rounded-xl border border-coffee-latte/30 focus:outline-none focus:ring-2 focus:ring-coffee-wood/20 transition-all"
                    placeholder="e.g. Strawberry Cloud Latte"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-coffee-ink/40">Price ($)</label>
                    <input 
                      name="price" type="number" step="0.1" required
                      className="w-full px-4 py-3 rounded-xl border border-coffee-latte/30 focus:outline-none focus:ring-2 focus:ring-coffee-wood/20 transition-all"
                      placeholder="6.50"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-coffee-ink/40">Type</label>
                    <select 
                      name="type" required
                      className="w-full px-4 py-3 rounded-xl border border-coffee-latte/30 focus:outline-none focus:ring-2 focus:ring-coffee-wood/20 transition-all bg-white"
                    >
                      <option value="drink">Drink</option>
                      <option value="dessert">Dessert</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-coffee-ink/40">Image URL</label>
                  <div className="flex gap-3">
                    <div className="w-12 h-12 rounded-xl bg-coffee-cream border border-coffee-latte/30 flex items-center justify-center text-coffee-ink/20 flex-shrink-0">
                      <ImageIcon size={20} />
                    </div>
                    <input 
                      name="image"
                      className="flex-1 px-4 py-3 rounded-xl border border-coffee-latte/30 focus:outline-none focus:ring-2 focus:ring-coffee-wood/20 transition-all text-sm"
                      placeholder="https://images.unsplash.com/..."
                    />
                  </div>
                </div>

                <div className="mt-4 p-4 bg-coffee-cream/50 rounded-2xl border border-coffee-latte/20">
                  <p className="text-xs text-coffee-ink/60 leading-relaxed">
                    <span className="font-bold text-coffee-wood">Pro Tip:</span> New products increase tip probability by 15% and order frequency for the first month!
                  </p>
                </div>

                <button type="submit" className="ins-button w-full py-4 mt-2 text-lg">
                  Confirm Launch
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Day End Modal */}
      <AnimatePresence>
        {showDayEndModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-coffee-ink/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white rounded-3xl p-10 w-full max-w-lg shadow-2xl text-center"
            >
              <div className="w-20 h-20 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 size={40} />
              </div>
              
              <h2 className="font-serif text-3xl font-bold mb-2">Day {gameState.day} Complete!</h2>
              <p className="text-coffee-ink/40 mb-8">Great job today! Here's how the shop performed.</p>
              
              <div className="grid grid-cols-3 gap-6 mb-10">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-coffee-ink/40 uppercase">Sales</span>
                  <span className="text-2xl font-bold text-coffee-wood">${lastDayStats.income.toFixed(2)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-coffee-ink/40 uppercase">Tips</span>
                  <span className="text-2xl font-bold text-green-600">${lastDayStats.tips.toFixed(2)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-coffee-ink/40 uppercase">Customers</span>
                  <span className="text-2xl font-bold">{lastDayStats.customers}</span>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <button 
                  onClick={handleNextDay}
                  className="ins-button w-full py-4 text-lg flex items-center justify-center gap-2"
                >
                  Prepare for Day {gameState.day + 1}
                  <ChevronRight size={20} />
                </button>
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => {
                      setShowDayEndModal(false);
                      setShowUpgradeModal(true);
                    }}
                    className="ins-button-outline py-4 text-lg"
                  >
                    Upgrade Shop
                  </button>
                  <button 
                    onClick={() => {
                      setShowDayEndModal(false);
                      setShowNewProductModal(true);
                    }}
                    className="ins-button-outline py-4 text-lg"
                  >
                    New Product
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-coffee-ink/40 backdrop-blur-sm"
              onClick={() => setShowUpgradeModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white rounded-3xl p-8 w-full max-w-2xl shadow-2xl"
            >
              <button 
                onClick={() => setShowUpgradeModal(false)}
                className="absolute top-6 right-6 text-coffee-ink/20 hover:text-coffee-ink transition-colors"
              >
                <X size={24} />
              </button>
              
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-coffee-wood text-white flex items-center justify-center">
                  <ChefHat size={28} />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-bold">Shop Upgrades</h2>
                  <p className="text-sm text-coffee-ink/40">Invest your savings to grow your business.</p>
                </div>
                <div className="ml-auto bg-green-50 px-4 py-2 rounded-xl border border-green-100">
                  <span className="text-[10px] font-bold text-green-600 uppercase block">Available Funds</span>
                  <span className="text-xl font-bold text-green-700">${gameState.totalSavings.toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {(Object.keys(UPGRADE_DATA) as Array<keyof typeof UPGRADE_DATA>).map(key => {
                  const upgrade = UPGRADE_DATA[key];
                  const level = gameState.upgrades[key];
                  const cost = upgrade.baseCost * level;
                  const isMax = level >= 5;
                  const canAfford = gameState.totalSavings >= cost;

                  return (
                    <div key={key} className="p-4 rounded-2xl border border-coffee-latte/30 bg-coffee-cream/20 flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-coffee-wood">
                          {getUpgradeIcon(upgrade.icon)}
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm font-bold">{upgrade.name}</h3>
                          <div className="flex gap-1 mt-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <div 
                                key={i} 
                                className={`h-1 flex-1 rounded-full ${i < level ? 'bg-coffee-wood' : 'bg-coffee-latte/30'}`} 
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-coffee-ink/60 leading-relaxed min-h-[32px]">
                        {upgrade.description}
                      </p>
                      <button 
                        disabled={isMax || !canAfford}
                        onClick={() => handleUpgrade(key)}
                        className={`mt-2 py-2 rounded-xl text-xs font-bold transition-all ${
                          isMax ? 'bg-gray-100 text-gray-400 cursor-not-allowed' :
                          canAfford ? 'bg-coffee-wood text-white hover:bg-coffee-ink' :
                          'bg-coffee-latte/20 text-coffee-ink/30 cursor-not-allowed'
                        }`}
                      >
                        {isMax ? 'MAX LEVEL' : `UPGRADE - $${cost.toFixed(0)}`}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 pt-6 border-t border-coffee-latte/20 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-coffee-ink/40 italic">
                  <Star size={14} className="text-yellow-500" />
                  Upgrades are permanent and persist across days.
                </div>
                <button 
                  onClick={() => setShowUpgradeModal(false)}
                  className="text-sm font-bold text-coffee-wood hover:underline"
                >
                  Back to Shop
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer / Status Bar */}
      <footer className="h-12 bg-coffee-ink text-white/50 px-8 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
        <div className="flex items-center gap-6">
          <span>System Status: Optimal</span>
          <span>Staff: 3 Active</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
          <span>Live Simulation Running</span>
        </div>
      </footer>
    </div>
  );
}
