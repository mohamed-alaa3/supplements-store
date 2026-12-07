import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { ThemeService } from '../../../core/services/theme.service';

interface ShellLink {
  path: string;
  en: string;
  ar: string;
  icon: string;
  exact?: boolean;
}

/**
 * Dashboard chrome shared by every admin/seller screen: a sticky sidebar
 * with the management sections, a top bar with greeting + theme/language
 * toggles, and a projected main area.
 *
 * Usage: <app-admin-shell> ...page content... </app-admin-shell>
 */
@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss'
})
export class AdminShellComponent {
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);
  readonly theme = inject(ThemeService);
  private router = inject(Router);

  readonly menuOpen = signal(false);

  private readonly adminLinks: ShellLink[] = [
    { path: '/admin', en: 'Overview', ar: 'نظرة عامة', icon: 'M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-4H4v4Zm10-16v4h6V4h-6Z', exact: true },
    { path: '/admin/orders', en: 'Orders', ar: 'الطلبات', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6M9 16h3' },
    { path: '/admin/products', en: 'Products', ar: 'المنتجات', icon: 'm4 7 8-4 8 4-8 4-8-4Zm0 0v10l8 4 8-4V7M12 11v10', exact: true },
    { path: '/admin/products/new', en: 'Add product', ar: 'إضافة منتج', icon: 'M12 5v14M5 12h14', exact: true },
    { path: '/admin/categories', en: 'Categories', ar: 'الأقسام', icon: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
    { path: '/admin/customers', en: 'Customers', ar: 'العملاء', icon: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 9c.7-3.4 2.7-5 6-5s5.3 1.6 6 5m1-14.5a3 3 0 0 1 0 5.8M18 15c1.8.6 2.8 2 3 4' }
  ];

  private readonly sellerLinks: ShellLink[] = [
    { path: '/seller', en: 'Dashboard', ar: 'لوحة التحكم', icon: 'M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-4H4v4Zm10-16v4h6V4h-6Z', exact: true },
    { path: '/seller/products/new', en: 'Add product', ar: 'إضافة منتج', icon: 'M12 5v14M5 12h14', exact: true }
  ];

  readonly links = computed(() => (this.auth.role() === 'seller' ? this.sellerLinks : this.adminLinks));

  readonly initials = computed(() =>
    (this.auth.user()?.fullName ?? 'A')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase()
  );

  readonly greeting = computed(() => {
    const h = new Date().getHours();
    const name = (this.auth.user()?.fullName ?? '').split(' ')[0];
    if (this.lang.lang() === 'ar') {
      return `${h < 12 ? 'صباح الخير' : 'مساء الخير'}${name ? '، ' + name : ''}`;
    }
    return `${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}${name ? ', ' + name : ''}`;
  });

  readonly today = computed(() =>
    new Date().toLocaleDateString(this.lang.lang() === 'ar' ? 'ar-EG' : 'en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    })
  );

  logout(): void {
    this.auth.logout(true);
  }

  goStore(): void {
    this.router.navigateByUrl('/');
  }
}
