import { CommonModule } from "@angular/common";
import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { Subject, combineLatest, of } from "rxjs";
import { catchError, debounceTime, switchMap } from "rxjs/operators";

import {
  Brand,
  Category,
  PaginationMeta,
  ProductListItem,
  ProductQueryParams,
} from "../../core/models";
import { ProductService } from "../../core/services/product.service";
import { CategoryService } from "../../core/services/category.service";
import { BrandService } from "../../core/services/brand.service";
import { WishlistService } from "../../core/services/wishlist.service";
import { LanguageService } from "../../core/services/language.service";
import { ToastService } from "../../core/services/toast.service";
import { AuthService } from "../../core/services/auth.service";

import { TranslatePipe } from "../../core/i18n/translate.pipe";
import { SplitTextDirective } from "../../core/motion/split-text.directive";
import { RevealDirective } from "../../core/motion/reveal.directive";
import { ProductCardComponent } from "../../shared/components/product-card/product-card.component";
import { LoadingSkeletonComponent } from "../../shared/components/loading-skeleton/loading-skeleton.component";
import { EmptyStateComponent } from "../../shared/components/empty-state/empty-state.component";

type AsyncState = "loading" | "success" | "empty" | "error";

@Component({
  selector: "app-shop",
  standalone: true,
  imports: [SplitTextDirective, 
    CommonModule,
    FormsModule,
    TranslatePipe,
    RevealDirective,
    ProductCardComponent,
    LoadingSkeletonComponent,
    EmptyStateComponent,
  ],
  templateUrl: "./shop.component.html",
  styleUrl: "./shop.component.scss",
})
export class ShopComponent implements OnInit {
  products = signal<ProductListItem[]>([]);
  state = signal<AsyncState>("loading");
  meta = signal<PaginationMeta | null>(null);

  categories = signal<Category[]>([]);
  brands = signal<Brand[]>([]);
  isFilterPanelOpen = signal(false);

  /**
   * True while the viewport is in "drawer mode" (<= 960px). Driven by
   * matchMedia so it always agrees with the @media (max-width: 960px)
   * rule in shop.component.scss — no resize handler, no timers.
   */
  readonly isDrawerMode = signal(false);

  /**
   * The drawer is only "hidden" (inert + aria-hidden) when it is
   * actually acting as a closed drawer. On desktop the filters are a
   * normal sidebar and must stay interactive.
   */
  readonly isDrawerHidden = computed(
    () => this.isDrawerMode() && !this.isFilterPanelOpen(),
  );

  private readonly destroyRef = inject(DestroyRef);

  query: ProductQueryParams = { page: 1, limit: 12, sort: "newest" };
  minPriceInput?: number;
  maxPriceInput?: number;

  /**
   * Every filter/sort/page change pushes here instead of calling the
   * HTTP client directly. debounceTime collapses several rapid taps
   * (e.g. ticking category + brand + in-stock one after another on
   * mobile) into a single outgoing request, and switchMap cancels any
   * still-pending request when a newer one is triggered — so a slow
   * response for a filter state the user has already changed can never
   * land after, and overwrite, a newer/faster one. This is what was
   * previously causing duplicate/racing API calls (and contributing to
   * 429s) when filters were changed quickly on mobile.
   */
  private readonly fetch$ = new Subject<void>();

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private brandService: BrandService,
    public wishlist: WishlistService,
    public lang: LanguageService,
    private toast: ToastService,
    public auth: AuthService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.watchDrawerBreakpoint();

    this.fetch$
      .pipe(
        debounceTime(120),
        switchMap(() =>
          this.productService.list(this.query).pipe(catchError(() => of(null))),
        ),
      )
      .subscribe((res) => {
        if (!res) {
          this.state.set("error");
          return;
        }
        this.products.set(res.data);
        this.meta.set(res.meta ?? null);
        this.state.set(res.data.length ? "success" : "empty");
      });

    this.categoryService
      .list()
      .subscribe((res) =>
        this.categories.set(this.flattenCategories(res.data)),
      );
    this.brandService.list().subscribe((res) => this.brands.set(res.data));

    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(
      ([params, queryParams]) => {
        const slug = params.get("slug");
        const search = queryParams.get("search");

        this.query = { page: 1, limit: 12, sort: "newest" };
        if (search) this.query.search = search;
        if (slug) {
          // /category/:slug — resolve slug -> id once categories are loaded.
          this.categoryService.getBySlug(slug).subscribe({
            next: (res) => {
              this.query.category = res.data._id;
              this.fetch();
            },
            error: () => this.fetch(),
          });
          return;
        }
        this.fetch();
      },
    );

    if (this.auth.isAuthenticated()) this.wishlist.refresh().subscribe();
  }
  // --- Drawer safety ---
  // Keep isDrawerMode in sync with the CSS breakpoint (960px) and close
  // the drawer when leaving drawer mode, so a stale "open" state can't
  // reappear after a resize / rotation.
  private watchDrawerBreakpoint(): void {
    if (typeof window === "undefined" || !window.matchMedia) return;

    const mq = window.matchMedia("(max-width: 960px)");
    this.isDrawerMode.set(mq.matches);

    const onChange = (e: MediaQueryListEvent) => {
      this.isDrawerMode.set(e.matches);
      if (!e.matches) this.isFilterPanelOpen.set(false);
    };

    mq.addEventListener("change", onChange);
    this.destroyRef.onDestroy(() => mq.removeEventListener("change", onChange));
  }

  // Close the drawer with the Escape key for a11y.
  @HostListener("document:keydown.escape")
  onEscape(): void {
    if (this.isFilterPanelOpen()) {
      this.isFilterPanelOpen.set(false);
    }
  }

  private flattenCategories(cats: Category[]): Category[] {
    const out: Category[] = [];
    const walk = (list: Category[]) =>
      list.forEach((c) => {
        out.push(c);
        if (c.children?.length) walk(c.children);
      });
    walk(cats);
    return out;
  }

  fetch(): void {
    this.state.set("loading");
    this.fetch$.next();
  }
  openFilterPanel(): void {
    this.isFilterPanelOpen.set(true);
  }

  closeFilterPanel(): void {
    this.isFilterPanelOpen.set(false);
  }

  toggleFilterPanel(): void {
    this.isFilterPanelOpen.update((open) => !open);
  }

  applyFilters(): void {
    this.query.minPrice = this.minPriceInput || undefined;
    this.query.maxPrice = this.maxPriceInput || undefined;
    this.query.page = 1;

    this.fetch();
    this.closeFilterPanel();
  }

  clearFilters(): void {
    this.minPriceInput = undefined;
    this.maxPriceInput = undefined;
    this.query = { page: 1, limit: 12, sort: this.query.sort };
    delete this.query.category;
    delete this.query.brand;
    delete this.query.minRating;
    delete this.query.inStock;
    this.fetch();
  }

  onSortChange(sort: string): void {
    this.query.sort = sort as ProductQueryParams["sort"];
    this.fetch();
  }

  toggleCategory(id: string): void {
    this.query.category = this.query.category === id ? undefined : id;
    this.query.page = 1;
  }

  /** Chip rail above the grid: toggles a category and fetches immediately. */
  quickCategory(id: string | null): void {
    this.query.category = id && this.query.category !== id ? id : undefined;
    this.query.page = 1;
    this.fetch();
  }

  /** Big page title: search term, active category, or the default. */
  get heroTitle(): string | null {
    if (this.query.search) return `“${this.query.search}”`;
    const c = this.categories().find((x) => x._id === this.query.category);
    return c ? this.categoryName(c) : null;
  }

  toggleBrand(id: string): void {
    this.query.brand = this.query.brand === id ? undefined : id;
    this.query.page = 1;
  }

  toggleInStock(): void {
    this.query.inStock = this.query.inStock ? undefined : true;
    this.query.page = 1;
  }

  goToPage(page: number): void {
    this.query.page = page;
    this.fetch();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  pageNumbers(total: number): number[] {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  categoryName(c: Category): string {
    return this.lang.pick(c.nameAr, c.nameEn);
  }

  isWishlisted(productId: string): boolean {
    return (this.wishlist.wishlist()?.items ?? []).some(
      (i) => i.product === productId,
    );
  }

  onToggleWishlist(product: ProductListItem): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.error(
        this.lang.pick("يرجى تسجيل الدخول أولاً", "Please log in first"),
      );
      return;
    }
    const existing = (this.wishlist.wishlist()?.items ?? []).find(
      (i) => i.product === product._id,
    );
    if (existing) {
      this.wishlist
        .removeItem(existing._id)
        .subscribe(() =>
          this.toast.success(
            this.lang.pick("تمت الإزالة من المفضلة", "Removed from wishlist"),
          ),
        );
    } else {
      this.wishlist
        .addItem({ product: product._id })
        .subscribe(() =>
          this.toast.success(
            this.lang.pick("تمت الإضافة إلى المفضلة", "Added to wishlist"),
          ),
        );
    }
  }
}
