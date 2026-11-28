require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const {
  Restaurant,
  Plan,
  Subscription,
  User,
  Table,
  Category,
  MenuItem,
  Deal,
  Reward,
  Game,
  Settings,
  Review,
} = require('../models');

async function seed() {
  await connectDB();
  console.log('Clearing existing seed data...');

  await Promise.all([
    Restaurant.deleteMany({}),
    Plan.deleteMany({}),
    Subscription.deleteMany({}),
    User.deleteMany({}),
    Table.deleteMany({}),
    Category.deleteMany({}),
    MenuItem.deleteMany({}),
    Deal.deleteMany({}),
    Reward.deleteMany({}),
    Game.deleteMany({}),
    Settings.deleteMany({}),
    Review.deleteMany({}),
  ]);

  // 1. Superadmin
  const superPassword = await User.hashPassword('SuperAdmin123!');
  await User.create({
    name: 'Platform Superadmin',
    email: 'superadmin@restosaas.local',
    passwordHash: superPassword,
    role: 'superadmin',
    restaurantId: null,
  });

  // 2. Plans
  const [starterPlan, proPlan] = await Plan.insertMany([
    {
      name: 'Starter',
      description: 'Great for cafes and small bistros',
      monthlyPrice: 49,
      yearlyPrice: 490,
      maxTables: 15,
      maxStaff: 10,
      features: ['QR Menu & Ordering', 'Waiter & Kitchen Panels', 'Basic Reports'],
    },
    {
      name: 'Pro Growth',
      description: 'Full suite with rewards, games, and analytics',
      monthlyPrice: 99,
      yearlyPrice: 990,
      maxTables: 60,
      maxStaff: 50,
      features: [
        'Unlimited QR Menus',
        'Multi-station Kitchen Display',
        'Customer Rewards & Games',
        'Split Bill & Email Receipts',
        'Advanced Analytics',
      ],
    },
  ]);

  // 3. Demo Restaurant
  const restaurant = await Restaurant.create({
    name: 'The Golden Fork',
    slug: 'the-golden-fork',
    address: '245 Market Street, San Francisco, CA',
    phone: '+1 (555) 234-5678',
    email: 'hello@goldenfork.local',
    currency: 'USD',
    taxRate: 8.5,
    wifiName: 'GoldenFork_Guest',
    wifiPassword: 'forkandknife2026',
    isActive: true,
  });

  await Settings.create({
    restaurantId: restaurant._id,
    restaurantOpen: true,
    allowSplitBill: true,
    tipOptions: [10, 15, 20],
    enableRewards: true,
    enableGames: true,
    autoSendToKitchen: false,
    receiptFooter: 'Thank you for dining at The Golden Fork!',
  });

  // 4. Active Subscription (1 year)
  const startDate = new Date();
  const expiryDate = new Date(startDate);
  expiryDate.setFullYear(expiryDate.getFullYear() + 1);

  await Subscription.create({
    restaurantId: restaurant._id,
    planId: proPlan._id,
    billingCycle: 'yearly',
    amountPaid: proPlan.yearlyPrice,
    startDate,
    expiryDate,
    status: 'active',
  });

  // 5. Demo Staff
  const staffPassword = await User.hashPassword('Demo123!');
  await User.insertMany([
    {
      restaurantId: restaurant._id,
      name: 'Alex Owner',
      email: 'owner@goldenfork.local',
      passwordHash: staffPassword,
      role: 'owner',
    },
    {
      restaurantId: restaurant._id,
      name: 'Maya Manager',
      email: 'manager@goldenfork.local',
      passwordHash: staffPassword,
      role: 'manager',
    },
    {
      restaurantId: restaurant._id,
      name: 'Sam Waiter',
      email: 'waiter@goldenfork.local',
      passwordHash: staffPassword,
      role: 'waiter',
    },
    {
      restaurantId: restaurant._id,
      name: 'Chef Leo',
      email: 'kitchen@goldenfork.local',
      passwordHash: staffPassword,
      role: 'kitchen',
      station: 'all',
    },
  ]);

  // 6. Tables
  const tableData = [
    { tableNumber: 'T1', name: 'Window 1', capacity: 2, floorArea: 'Main Hall', position: { x: 1, y: 1 } },
    { tableNumber: 'T2', name: 'Window 2', capacity: 4, floorArea: 'Main Hall', position: { x: 2, y: 1 } },
    { tableNumber: 'T3', name: 'Center Booth', capacity: 6, floorArea: 'Main Hall', position: { x: 1, y: 2 } },
    { tableNumber: 'T4', name: 'Patio 1', capacity: 4, floorArea: 'Patio', position: { x: 2, y: 2 } },
    { tableNumber: 'T5', name: 'Patio 2', capacity: 4, floorArea: 'Patio', position: { x: 3, y: 2 } },
    { tableNumber: 'T6', name: 'VIP Lounge', capacity: 8, floorArea: 'VIP', position: { x: 3, y: 1 } },
  ];

  await Table.insertMany(
    tableData.map((t, idx) => ({
      ...t,
      restaurantId: restaurant._id,
      qrToken: `demo-table-${idx + 1}`,
      status: 'available',
    }))
  );

  // 7. Categories & Menu Items
  const [starters, mains, grill, drinks, desserts] = await Category.insertMany([
    { restaurantId: restaurant._id, name: 'Starters', sortOrder: 1, station: 'kitchen' },
    { restaurantId: restaurant._id, name: 'Mains', sortOrder: 2, station: 'kitchen' },
    { restaurantId: restaurant._id, name: 'Wood-Fired Grill', sortOrder: 3, station: 'grill' },
    { restaurantId: restaurant._id, name: 'Drinks & Mocktails', sortOrder: 4, station: 'bar' },
    { restaurantId: restaurant._id, name: 'Desserts', sortOrder: 5, station: 'dessert' },
  ]);

  await MenuItem.insertMany([
    {
      restaurantId: restaurant._id,
      categoryId: starters._id,
      name: 'Crispy Calamari',
      description: 'Lightly battered calamari with lemon aioli and marinara.',
      price: 12.5,
      allergens: ['Shellfish', 'Gluten'],
      spiceLevel: 'mild',
      station: 'kitchen',
      isFeatured: true,
    },
    {
      restaurantId: restaurant._id,
      categoryId: starters._id,
      name: 'Spicy Buffalo Cauliflower',
      description: 'Crispy florets tossed in house buffalo glaze with ranch.',
      price: 10.0,
      allergens: ['Dairy'],
      spiceLevel: 'hot',
      station: 'kitchen',
    },
    {
      restaurantId: restaurant._id,
      categoryId: mains._id,
      name: 'Truffle Mushroom Pasta',
      description: 'Handmade tagliatelle, wild mushrooms, parmesan cream.',
      price: 19.0,
      allergens: ['Dairy', 'Gluten'],
      spiceLevel: 'none',
      sizes: [
        { name: 'Regular', price: 19.0 },
        { name: 'Large', price: 24.0 },
      ],
      station: 'kitchen',
      isFeatured: true,
    },
    {
      restaurantId: restaurant._id,
      categoryId: grill._id,
      name: 'Smoked Ribeye Steak',
      description: '12oz prime ribeye with garlic herb butter and roasted potatoes.',
      price: 32.0,
      allergens: ['Dairy'],
      spiceLevel: 'mild',
      sizes: [
        { name: '10oz', price: 28.0 },
        { name: '14oz', price: 36.0 },
      ],
      station: 'grill',
      isFeatured: true,
    },
    {
      restaurantId: restaurant._id,
      categoryId: drinks._id,
      name: 'Mango Mint Cooler',
      description: 'Fresh mango puree, crushed mint, lime, and sparkling soda.',
      price: 6.5,
      allergens: [],
      spiceLevel: 'none',
      sizes: [
        { name: 'Regular', price: 6.5 },
        { name: 'Pitcher', price: 18.0 },
      ],
      station: 'bar',
    },
    {
      restaurantId: restaurant._id,
      categoryId: desserts._id,
      name: 'Warm Chocolate Lava Cake',
      description: 'Molten dark chocolate cake served with vanilla bean gelato.',
      price: 9.5,
      allergens: ['Dairy', 'Eggs', 'Gluten'],
      spiceLevel: 'none',
      station: 'dessert',
    },
  ]);

  // 8. Deals, Rewards, Games, Sample Review
  await Deal.create({
    restaurantId: restaurant._id,
    title: 'Welcome 10% Off',
    description: 'Enjoy 10% off orders over $25',
    code: 'WELCOME10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 25,
    isActive: true,
  });

  await Reward.insertMany([
    {
      restaurantId: restaurant._id,
      title: 'Free Mango Mint Cooler',
      description: 'Redeem for a refreshing mocktail',
      pointsRequired: 100,
      discountType: 'free_item',
      discountValue: 6.5,
      code: 'FREEDRINK',
    },
    {
      restaurantId: restaurant._id,
      title: '$5 Off Next Order',
      description: 'Instant $5 discount on your bill',
      pointsRequired: 200,
      discountType: 'fixed',
      discountValue: 5,
      code: 'FIVEOFF',
    },
  ]);

  await Game.create({
    restaurantId: restaurant._id,
    name: 'Spin & Win',
    type: 'spin_wheel',
    description: 'Spin the wheel while you wait for your food!',
    prizes: [
      { label: '10% Off (WELCOME10)', discountCode: 'WELCOME10', probability: 30 },
      { label: 'Free Drink (FREEDRINK)', discountCode: 'FREEDRINK', probability: 15 },
      { label: 'Better Luck Next Time!', discountCode: '', probability: 55 },
    ],
  });

  await Review.create({
    restaurantId: restaurant._id,
    customerName: 'Jordan K.',
    rating: 5,
    foodRating: 5,
    serviceRating: 5,
    comment: 'Super fast QR ordering and the truffle pasta was amazing!',
  });

  console.log('Seed complete!');
  console.log('-------------------------------------------');
  console.log('Superadmin : superadmin@restosaas.local / SuperAdmin123!');
  console.log('Owner      : owner@goldenfork.local / Demo123!');
  console.log('Manager    : manager@goldenfork.local / Demo123!');
  console.log('Waiter     : waiter@goldenfork.local / Demo123!');
  console.log('Kitchen    : kitchen@goldenfork.local / Demo123!');
  console.log('Customer QR: ?qr=demo-table-1 (through demo-table-6)');
  console.log('-------------------------------------------');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
