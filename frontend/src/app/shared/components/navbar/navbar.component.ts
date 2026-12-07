import { CommonModule } from "@angular/common";
import { Component, ElementRef, HostListener, ViewChild, computed, effect, signal } from "@angular/core";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";

import { AuthService } from "../../../core/services/auth.service";
import { CartService } from "../../../core/services/cart.service";
import { CartDrawerService } from "../../../core/services/cart-drawer.service";
import { WishlistService } from "../../../core/services/wishlist.service";
import { ThemeService } from "../../../core/services/theme.service";
import { LanguageService } from "../../../core/services/language.service";
import { TranslatePipe } from "../../../core/i18n/translate.pipe";

@Component({
  selector: "app-navbar",
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: "./navbar.component.html",
  styleUrl: "./navbar.component.scss",
})
export class NavbarComponent {
  @ViewChild("searchInput") searchInput?: ElementRef<HTMLInputElement>;

  readonly links = [
    { path: "/shop", key: "nav.shop" },
    { path: "/bundles", key: "nav.bundles" },
    { path: "/bundle-builder", key: "nav.bundleBuilder" },
    { path: "/about", key: "nav.about" },
    { path: "/contact", key: "nav.contact" },
  ];

  readonly popularSearches = ["Whey", "Creatine", "Mass Gainer", "Pre-Workout", "Optimum Nutrition", "BCAA", "Omega 3"];

  readonly isScrolled = signal(false);
  readonly isHidden = signal(false);
  readonly isMobileMenuOpen = signal(false);
  readonly isAccountMenuOpen = signal(false);
  readonly isSearchOpen = signal(false);
  readonly cartBump = signal(false);

  readonly initials = computed(() => {
    const name = this.auth.user()?.fullName?.trim();
    if (!name) return "";
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase();
  });

  private lastCount = 0;
  private lastY = 0;
  private bumpTimeout?: ReturnType<typeof setTimeout>;

  constructor(
    public auth: AuthService,
    public cart: CartService,
    public cartDrawer: CartDrawerService,
    public wishlist: WishlistService,
    public theme: ThemeService,
    public lang: LanguageService,
    private router: Router,
    private host: ElementRef<HTMLElement>,
  ) {
    effect(
      () => {
        const count = this.cart.itemCount();
        if (count > this.lastCount) {
          this.cartBump.set(true);
          clearTimeout(this.bumpTimeout);
          this.bumpTimeout = setTimeout(() => this.cartBump.set(false), 600);
        }
        this.lastCount = count;
      },
      { allowSignalWrites: true },
    );
  }

  @HostListener("window:scroll")
  onScroll(): void {
    const y = window.scrollY;
    this.isScrolled.set(y > 12);
    // Hide while scrolling down past the hero, reveal on any upward scroll.
    const delta = y - this.lastY;
    if (Math.abs(delta) > 6) {
      this.isHidden.set(delta > 0 && y > 320);
      this.lastY = y;
    }
  }

  @HostListener("document:keydown", ["$event"])
  onKey(e: KeyboardEvent): void {
    const target = e.target as HTMLElement;
    const typing = /^(input|textarea|select)$/i.test(target?.tagName) || target?.isContentEditable;
    if (e.key === "/" && !typing && !this.isSearchOpen()) {
      e.preventDefault();
      this.openSearch();
    } else if (e.key === "Escape") {
      this.closeSearch();
      this.isAccountMenuOpen.set(false);
      this.closeMobileMenu();
    }
  }

  @HostListener("document:click", ["$event"])
  onDocClick(e: MouseEvent): void {
    if (!this.isAccountMenuOpen()) return;
    const account = this.host.nativeElement.querySelector(".navbar__account");
    if (account && !account.contains(e.target as Node)) this.isAccountMenuOpen.set(false);
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((value) => !value);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  navigateMobile(url: string): void {
    this.isMobileMenuOpen.set(false);
    this.router.navigateByUrl(url);
  }

  toggleAccountMenu(): void {
    this.isAccountMenuOpen.update((value) => !value);
  }

  openSearch(): void {
    this.isMobileMenuOpen.set(false);
    this.isSearchOpen.set(true);
    setTimeout(() => this.searchInput?.nativeElement.focus(), 60);
  }

  closeSearch(): void {
    this.isSearchOpen.set(false);
  }

  onLogout(): void {
    this.cart.resetLocal();
    this.wishlist.resetLocal();
    this.isAccountMenuOpen.set(false);
    this.isMobileMenuOpen.set(false);
    this.auth.logout(true);
  }

  goToSearch(query: string): void {
    const value = query.trim();
    if (!value) return;
    this.closeMobileMenu();
    this.closeSearch();
    this.router.navigate(["/search"], { queryParams: { search: value } });
  }
}
