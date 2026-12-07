import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from "../../../environments/environment";
import { ApiSuccess } from "../models";

export interface AdminOverview {
  productsCount: number;
  usersCount: number;
  sellersCount: number;
  ordersCount: number;
  pendingReviewsCount: number;
  lowStockVariantsCount: number;
  // Analytics (older backends may omit these — the UI treats them as optional)
  outOfStockVariantsCount?: number;
  revenue?: number;
  averageOrderValue?: number;
  period?: {
    days: number;
    revenue: number;
    orders: number;
    newUsers: number;
    revenueChange: number;
    ordersChange: number;
    newUsersChange: number;
  };
  revenueByDay?: Array<{ date: string; revenue: number; orders: number }>;
  ordersByStatus?: Record<string, number>;
  topProducts?: Array<{ productId: string; nameEn: string; nameAr: string; units: number; revenue: number; imageUrl: string | null }>;
  recentOrders?: Array<{
    _id: string;
    orderNumber: string;
    total: number;
    currency: string;
    orderStatus: string;
    paymentStatus: string;
    createdAt: string;
    itemsCount: number;
    customerName: string | null;
    customerEmail: string | null;
  }>;
  lowStock?: Array<{
    inventoryId: string;
    sku: string;
    flavor: string | null;
    sizeLabel: string | null;
    productId: string | null;
    nameEn: string;
    nameAr: string;
    available: number;
    threshold: number;
    status: string;
  }>;
}

/** Thin wrapper for the admin overview endpoint; CRUD for each resource lives in its own service (ProductService, OrderService, etc.) to avoid one god-service. */
@Injectable({ providedIn: "root" })
export class AdminService {
  private readonly base = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  getOverview(): Observable<ApiSuccess<AdminOverview>> {
    return this.http.get<ApiSuccess<AdminOverview>>(`${this.base}/overview`);
  }
}
