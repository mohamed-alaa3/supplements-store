const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const Product = require('../models/Product');
const User = require('../models/User');
const SellerProfile = require('../models/SellerProfile');
const Order = require('../models/Order');
const Review = require('../models/Review');
const Inventory = require('../models/Inventory');
const ProductImage = require('../models/ProductImage');

const DAY = 24 * 60 * 60 * 1000;
/** Orders in these states never turned into revenue. */
const NON_REVENUE = ['cancelled', 'returned'];

const pctChange = (current, previous) => {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

/** Sum of revenue + order count for orders created in [from, to). */
const periodTotals = async (from, to) => {
  const [row] = await Order.aggregate([
    { $match: { createdAt: { $gte: from, $lt: to }, orderStatus: { $nin: NON_REVENUE } } },
    { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }
  ]);
  return { revenue: row?.revenue || 0, orders: row?.orders || 0 };
};

// GET /api/admin/overview
const getOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const days = 30;
  const start = new Date(now.getTime() - days * DAY);
  start.setHours(0, 0, 0, 0);
  const prevStart = new Date(start.getTime() - days * DAY);

  const [
    productsCount,
    usersCount,
    sellersCount,
    ordersCount,
    pendingReviewsCount,
    lowStockVariantsCount,
    outOfStockVariantsCount,
    lifetime,
    current,
    previous,
    newUsers,
    prevNewUsers,
    dailyRows,
    statusRows,
    topRows,
    recentOrders,
    lowStockRows
  ] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    User.countDocuments(),
    SellerProfile.countDocuments({ status: 'active' }),
    Order.countDocuments(),
    Review.countDocuments({ status: 'pending' }),
    Inventory.countDocuments({ status: 'low_stock' }),
    Inventory.countDocuments({ status: 'out_of_stock' }),
    Order.aggregate([
      { $match: { orderStatus: { $nin: NON_REVENUE } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }
    ]),
    periodTotals(start, now),
    periodTotals(prevStart, start),
    User.countDocuments({ createdAt: { $gte: start } }),
    User.countDocuments({ createdAt: { $gte: prevStart, $lt: start } }),
    Order.aggregate([
      { $match: { createdAt: { $gte: start }, orderStatus: { $nin: NON_REVENUE } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 }
        }
      }
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { orderStatus: { $nin: NON_REVENUE } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          nameEn: { $first: '$items.nameEn' },
          nameAr: { $first: '$items.nameAr' },
          units: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' }
        }
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 }
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select('orderNumber total currency orderStatus paymentStatus createdAt user items')
      .populate('user', 'fullName email')
      .lean(),
    Inventory.find({ status: { $in: ['low_stock', 'out_of_stock'] } })
      .sort({ stockQuantity: 1 })
      .limit(6)
      .populate({ path: 'variant', select: 'sku flavor sizeLabel product', populate: { path: 'product', select: 'nameEn nameAr' } })
      .lean()
  ]);

  // Fill every day of the window so the chart has a continuous x-axis.
  const byDay = new Map(dailyRows.map((r) => [r._id, r]));
  const revenueByDay = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(start.getTime() + (i + 1) * DAY);
    const key = d.toISOString().slice(0, 10);
    const row = byDay.get(key);
    revenueByDay.push({ date: key, revenue: row?.revenue || 0, orders: row?.orders || 0 });
  }

  const images = await ProductImage.find({ product: { $in: topRows.map((r) => r._id) } })
    .sort({ isPrimary: -1, sortOrder: 1 })
    .select('product url')
    .lean();
  const imageFor = new Map();
  images.forEach((img) => {
    const key = String(img.product);
    if (!imageFor.has(key)) imageFor.set(key, img.url);
  });

  const lifetimeRevenue = lifetime[0]?.revenue || 0;
  const lifetimeOrders = lifetime[0]?.orders || 0;

  sendSuccess(res, {
    data: {
      productsCount,
      usersCount,
      sellersCount,
      ordersCount,
      pendingReviewsCount,
      lowStockVariantsCount,
      outOfStockVariantsCount,
      revenue: lifetimeRevenue,
      averageOrderValue: lifetimeOrders ? Math.round(lifetimeRevenue / lifetimeOrders) : 0,
      period: {
        days,
        revenue: current.revenue,
        orders: current.orders,
        newUsers,
        revenueChange: pctChange(current.revenue, previous.revenue),
        ordersChange: pctChange(current.orders, previous.orders),
        newUsersChange: pctChange(newUsers, prevNewUsers)
      },
      revenueByDay,
      ordersByStatus: Object.fromEntries(statusRows.map((r) => [r._id, r.count])),
      topProducts: topRows.map((r) => ({
        productId: r._id,
        nameEn: r.nameEn,
        nameAr: r.nameAr,
        units: r.units,
        revenue: r.revenue,
        imageUrl: imageFor.get(String(r._id)) || null
      })),
      recentOrders: recentOrders.map((o) => ({
        _id: o._id,
        orderNumber: o.orderNumber,
        total: o.total,
        currency: o.currency,
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt,
        itemsCount: (o.items || []).reduce((n, i) => n + i.quantity, 0),
        customerName: o.user?.fullName || null,
        customerEmail: o.user?.email || null
      })),
      lowStock: lowStockRows
        .filter((row) => row.variant)
        .map((row) => ({
          inventoryId: row._id,
          sku: row.variant.sku,
          flavor: row.variant.flavor || null,
          sizeLabel: row.variant.sizeLabel || null,
          productId: row.variant.product?._id || null,
          nameEn: row.variant.product?.nameEn || row.variant.sku,
          nameAr: row.variant.product?.nameAr || row.variant.sku,
          available: Math.max(0, row.stockQuantity - row.reservedQuantity),
          threshold: row.lowStockThreshold,
          status: row.status
        }))
    }
  });
});

module.exports = { getOverview };
