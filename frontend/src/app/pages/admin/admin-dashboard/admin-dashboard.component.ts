import { CommonModule } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { finalize } from "rxjs";

import { AdminOverview, AdminService } from "../../../core/services/admin.service";
import { LanguageService } from "../../../core/services/language.service";
import { TranslatePipe } from "../../../core/i18n/translate.pipe";
import { CountUpDirective } from "../../../core/motion/count-up.directive";
import { SpotlightDirective } from "../../../core/motion/spotlight.directive";
import { AdminShellComponent } from "../../../shared/components/admin-shell/admin-shell.component";

interface Kpi {
  key: string;
  en: string;
  ar: string;
  value: number;
  prefix?: string;
  change?: number;
  icon: string;
  tone: "volt" | "ember" | "lime" | "sky";
  spark: string;
}

const STATUS_META: Record<string, { en: string; ar: string; color: string }> = {
  pending: { en: "Pending", ar: "قيد الانتظار", color: "#ffb020" },
  confirmed: { en: "Confirmed", ar: "مؤكد", color: "#38bdf8" },
  processing: { en: "Processing", ar: "قيد التجهيز", color: "#a78bfa" },
  shipped: { en: "Shipped", ar: "تم الشحن", color: "#ff6324" },
  delivered: { en: "Delivered", ar: "تم التوصيل", color: "#22c55e" },
  cancelled: { en: "Cancelled", ar: "ملغي", color: "#ef4444" },
  returned: { en: "Returned", ar: "مرتجع", color: "#94a3b8" },
};

/** Chart frame (SVG user units). */
const W = 640;
const H = 240;
const PAD = { t: 16, r: 8, b: 28, l: 8 };

@Component({
  selector: "app-admin-dashboard",
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe, AdminShellComponent, CountUpDirective, SpotlightDirective],
  templateUrl: "./admin-dashboard.component.html",
  styleUrl: "./admin-dashboard.component.scss",
})
export class AdminDashboardComponent implements OnInit {
  private adminService = inject(AdminService);
  readonly lang = inject(LanguageService);

  overview = signal<AdminOverview | null>(null);
  loading = signal(true);
  error = signal(false);
  hoverIndex = signal<number | null>(null);
  hoverStatus = signal<string | null>(null);

  readonly Math = Math;
  readonly chartW = W;
  readonly chartH = H;

  ngOnInit(): void {
    this.loadOverview();
  }

  private loadOverview(): void {
    this.loading.set(true);
    this.error.set(false);
    this.adminService
      .getOverview()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.overview.set(res.data),
        error: () => this.error.set(true),
      });
  }

  retry(): void {
    this.loadOverview();
  }

  // ---------------------------------------------------------------- KPIs
  readonly days = computed(() => this.overview()?.revenueByDay ?? []);

  readonly kpis = computed<Kpi[]>(() => {
    const o = this.overview();
    if (!o) return [];
    const d = this.days();
    return [
      {
        key: "revenue",
        en: "Revenue (30d)",
        ar: "الإيرادات (٣٠ يوم)",
        value: Math.round(o.period?.revenue ?? o.revenue ?? 0),
        change: o.period?.revenueChange,
        tone: "volt",
        icon: "M12 2v20M17 6.5C17 4.6 14.8 3.5 12 3.5S7 4.8 7 7s2.2 3.2 5 3.8 5 1.8 5 4.2-2.2 3.5-5 3.5-5-1.1-5-3",
        spark: this.sparkPath(d.map((x) => x.revenue)),
      },
      {
        key: "orders",
        en: "Orders (30d)",
        ar: "الطلبات (٣٠ يوم)",
        value: o.period?.orders ?? o.ordersCount,
        change: o.period?.ordersChange,
        tone: "ember",
        icon: "M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6M9 16h3",
        spark: this.sparkPath(d.map((x) => x.orders)),
      },
      {
        key: "aov",
        en: "Avg. order value",
        ar: "متوسط قيمة الطلب",
        value: Math.round(o.averageOrderValue ?? 0),
        tone: "sky",
        icon: "M4 19V9m6 10V5m6 14v-7m4 7H2",
        spark: this.sparkPath(d.map((x) => (x.orders ? x.revenue / x.orders : 0))),
      },
      {
        key: "customers",
        en: "New customers",
        ar: "عملاء جدد",
        value: o.period?.newUsers ?? o.usersCount,
        change: o.period?.newUsersChange,
        tone: "lime",
        icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 10c.7-3.6 3-5.5 6-5.5s5.3 1.9 6 5.5M17 4a3.5 3.5 0 0 1 0 6.8M19 15c1.6.6 2.6 2.4 3 5",
        spark: "",
      },
    ];
  });

  readonly miniStats = computed(() => {
    const o = this.overview();
    if (!o) return [];
    return [
      { en: "Products", ar: "المنتجات", value: o.productsCount, link: "/admin/products" },
      { en: "Customers", ar: "العملاء", value: o.usersCount, link: "/admin/customers" },
      { en: "Sellers", ar: "البائعين", value: o.sellersCount, link: null },
      { en: "Pending reviews", ar: "مراجعات معلّقة", value: o.pendingReviewsCount, link: null, alert: o.pendingReviewsCount > 0 },
      { en: "Low stock", ar: "مخزون قليل", value: o.lowStockVariantsCount, link: "/admin/products", alert: o.lowStockVariantsCount > 0 },
      { en: "Out of stock", ar: "نفد المخزون", value: o.outOfStockVariantsCount ?? 0, link: "/admin/products", alert: (o.outOfStockVariantsCount ?? 0) > 0 },
    ];
  });

  // --------------------------------------------------------------- chart
  private readonly maxRevenue = computed(() => {
    const max = Math.max(0, ...this.days().map((d) => d.revenue));
    if (max <= 0) return 100;
    const mag = Math.pow(10, Math.floor(Math.log10(max)));
    return Math.ceil(max / mag) * mag;
  });

  readonly points = computed(() => {
    const d = this.days();
    if (!d.length) return [] as Array<{ x: number; y: number }>;
    const innerW = W - PAD.l - PAD.r;
    const innerH = H - PAD.t - PAD.b;
    const max = this.maxRevenue();
    return d.map((day, i) => ({
      x: PAD.l + (d.length === 1 ? innerW / 2 : (i / (d.length - 1)) * innerW),
      y: PAD.t + innerH - (day.revenue / max) * innerH,
    }));
  });

  readonly linePath = computed(() => this.smooth(this.points()));
  readonly areaPath = computed(() => {
    const p = this.points();
    if (!p.length) return "";
    const base = H - PAD.b;
    return `${this.smooth(p)} L${p[p.length - 1].x},${base} L${p[0].x},${base} Z`;
  });

  readonly gridLines = computed(() => {
    const max = this.maxRevenue();
    const innerH = H - PAD.t - PAD.b;
    return [0, 0.25, 0.5, 0.75, 1].map((f) => ({
      y: PAD.t + innerH - f * innerH,
      label: this.compact(max * f),
    }));
  });

  readonly xLabels = computed(() => {
    const d = this.days();
    const p = this.points();
    if (!d.length) return [];
    const step = Math.max(1, Math.floor(d.length / 6));
    return d
      .map((day, i) => ({ i, day }))
      .filter(({ i }) => i % step === 0 || i === d.length - 1)
      .map(({ i, day }) => ({ x: p[i].x, label: this.shortDate(day.date) }));
  });

  readonly hovered = computed(() => {
    const i = this.hoverIndex();
    if (i === null) return null;
    const day = this.days()[i];
    const pt = this.points()[i];
    if (!day || !pt) return null;
    return { ...day, ...pt, leftPct: (pt.x / W) * 100, topPct: (pt.y / H) * 100, label: this.shortDate(day.date) };
  });

  readonly chartTotals = computed(() => {
    const d = this.days();
    return {
      revenue: d.reduce((s, x) => s + x.revenue, 0),
      orders: d.reduce((s, x) => s + x.orders, 0),
      best: d.reduce((b, x) => (x.revenue > (b?.revenue ?? -1) ? x : b), null as null | (typeof d)[number]),
    };
  });

  onChartMove(ev: PointerEvent, svg: Element): void {
    const p = this.points();
    if (!p.length) return;
    const rect = svg.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    let best = 0;
    for (let i = 1; i < p.length; i++) if (Math.abs(p[i].x - x) < Math.abs(p[best].x - x)) best = i;
    this.hoverIndex.set(best);
  }

  // --------------------------------------------------------------- donut
  readonly donut = computed(() => {
    const by = this.overview()?.ordersByStatus ?? {};
    const entries = Object.keys(STATUS_META)
      .map((k) => ({ key: k, value: by[k] ?? 0, ...STATUS_META[k] }))
      .filter((e) => e.value > 0);
    const total = entries.reduce((s, e) => s + e.value, 0);
    const C = 2 * Math.PI * 52;
    let offset = 0;
    const segments = entries.map((e, i) => {
      const len = total ? (e.value / total) * C : 0;
      const seg = { ...e, pct: total ? Math.round((e.value / total) * 100) : 0, dash: `${Math.max(0, len - 3)} ${C}`, offset: -offset, i };
      offset += len;
      return seg;
    });
    return { total, segments };
  });

  readonly donutFocus = computed(() => {
    const k = this.hoverStatus();
    const d = this.donut();
    return k ? d.segments.find((s) => s.key === k) ?? null : null;
  });

  // ------------------------------------------------------------ lists
  readonly topProducts = computed(() => {
    const list = this.overview()?.topProducts ?? [];
    const max = Math.max(1, ...list.map((p) => p.revenue));
    return list.map((p, i) => ({ ...p, rank: i + 1, pct: Math.max(4, (p.revenue / max) * 100) }));
  });

  readonly recentOrders = computed(() => this.overview()?.recentOrders ?? []);
  readonly lowStock = computed(() => this.overview()?.lowStock ?? []);

  status(key: string) {
    return STATUS_META[key] ?? { en: key, ar: key, color: "#94a3b8" };
  }

  money(n: number): string {
    return Math.round(n).toLocaleString("en-US");
  }

  currency(): string {
    return this.lang.pick("ج.م", "EGP");
  }

  initials(name: string | null): string {
    if (!name) return "?";
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]!.toUpperCase())
      .join("");
  }

  timeAgo(iso: string): string {
    const diff = Math.max(0, Date.now() - new Date(iso).getTime());
    const m = Math.floor(diff / 60000);
    const ar = this.lang.lang() === "ar";
    if (m < 1) return ar ? "الآن" : "just now";
    if (m < 60) return ar ? `منذ ${m} د` : `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return ar ? `منذ ${h} س` : `${h}h ago`;
    const d = Math.floor(h / 24);
    return ar ? `منذ ${d} يوم` : `${d}d ago`;
  }

  // ---------------------------------------------------------- helpers
  private shortDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString(this.lang.lang() === "ar" ? "ar-EG" : "en-US", { month: "short", day: "numeric" });
  }

  private compact(n: number): string {
    if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1000) return `${+(n / 1000).toFixed(1)}k`;
    return `${Math.round(n)}`;
  }

  /** Monotone-ish smooth path through points (cardinal spline, tension 0.2). */
  private smooth(p: Array<{ x: number; y: number }>): string {
    if (!p.length) return "";
    if (p.length === 1) return `M${p[0].x},${p[0].y}`;
    let d = `M${p[0].x},${p[0].y}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] ?? p[i];
      const p1 = p[i];
      const p2 = p[i + 1];
      const p3 = p[i + 2] ?? p2;
      const t = 0.2;
      const c1x = p1.x + (p2.x - p0.x) * t;
      const c1y = Math.min(H - PAD.b, p1.y + (p2.y - p0.y) * t);
      const c2x = p2.x - (p3.x - p1.x) * t;
      const c2y = Math.min(H - PAD.b, p2.y - (p3.y - p1.y) * t);
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }
    return d;
  }

  /** Tiny sparkline in a 100x32 box. */
  private sparkPath(values: number[]): string {
    if (values.length < 2) return "";
    const v = values.slice(-14);
    const max = Math.max(...v);
    const min = Math.min(...v);
    const span = max - min || 1;
    return v
      .map((n, i) => `${i ? "L" : "M"}${((i / (v.length - 1)) * 100).toFixed(1)},${(30 - ((n - min) / span) * 28).toFixed(1)}`)
      .join(" ");
  }
}
