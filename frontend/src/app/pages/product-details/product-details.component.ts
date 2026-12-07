import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import gsap from 'gsap';
import { flyToCart } from '../../core/motion/fly-to-cart';
import Swiper from 'swiper';
import { Thumbs, FreeMode, Navigation } from 'swiper/modules';

import { ProductImage, ProductListItem, ProductVariant, Review, StockState } from '../../core/models';
import { ProductService } from '../../core/services/product.service';
import { VariantService } from '../../core/services/variant.service';
import { ReviewService } from '../../core/services/review.service';
import { CartService } from '../../core/services/cart.service';
import { CartDrawerService } from '../../core/services/cart-drawer.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { MotionService } from '../../core/services/motion.service';
import { ToastService } from '../../core/services/toast.service';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { RevealDirective } from '../../core/motion/reveal.directive';
import { RatingComponent } from '../../shared/components/rating/rating.component';
import { PriceTagComponent } from '../../shared/components/price-tag/price-tag.component';
import { StockBadgeComponent } from '../../shared/components/stock-badge/stock-badge.component';
import { QuantitySelectorComponent } from '../../shared/components/quantity-selector/quantity-selector.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton/loading-skeleton.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { MediaUrlPipe } from '../../core/pipes/media-url.pipe';

type AsyncState = 'loading' | 'success' | 'empty' | 'error';

@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterLink, TranslatePipe, RevealDirective,
    RatingComponent, PriceTagComponent, StockBadgeComponent, QuantitySelectorComponent,
    LoadingSkeletonComponent, EmptyStateComponent, MediaUrlPipe
  ],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.scss'
})
export class ProductDetailsComponent implements OnInit {
  @ViewChild('mainSwiperEl') mainSwiperEl?: ElementRef<HTMLElement>;
  @ViewChild('thumbSwiperEl') thumbSwiperEl?: ElementRef<HTMLElement>;
  @ViewChild('buyBox') buyBox?: ElementRef<HTMLElement>;

  state = signal<AsyncState>('loading');
  product = signal<ProductListItem | null>(null);
  images = signal<ProductImage[]>([]);
  variants = signal<ProductVariant[]>([]);
  selectedVariant = signal<ProductVariant | null>(null);
  quantity = signal(1);

  reviewsState = signal<AsyncState>('loading');
  reviews = signal<Review[]>([]);
  reviewForm = { rating: 5, title: '', comment: '' };
  submittingReview = signal(false);

  addingToCart = signal(false);

  private mainSwiper?: Swiper;
  private thumbSwiper?: Swiper;
  private productId = '';

  readonly effectivePrice = computed(() => {
    const p = this.product();
    const v = this.selectedVariant();
    if (!p || !v) return 0;
    if (p.discountType === 'percentage') return v.price * (1 - p.discountValue / 100);
    if (p.discountType === 'fixed') return Math.max(0, v.price - p.discountValue);
    return v.price;
  });

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private variantService: VariantService,
    private reviewService: ReviewService,
    public cart: CartService,
    private cartDrawer: CartDrawerService,
    public wishlist: WishlistService,
    public auth: AuthService,
    public lang: LanguageService,
    private motion: MotionService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (!id) return;
      this.productId = id;
      this.load(id);
    });

    if (this.auth.isAuthenticated()) this.wishlist.refresh().subscribe();
  }

  private load(id: string): void {
    this.state.set('loading');
    this.reviewsState.set('loading');

    forkJoin({
      product: this.productService.getById(id),
      images: this.productService.getImages(id),
      variants: this.variantService.listForProduct(id)
    }).subscribe({
      next: ({ product, images, variants }) => {
        this.product.set(product.data);
        this.images.set(images.data);
        this.variants.set(variants.data);

        const initial = variants.data.find((v) => v.isDefault) ?? variants.data[0] ?? null;
        this.selectedVariant.set(initial);

        this.state.set('success');
        setTimeout(() => {
          this.initGallery();
          this.playEntrance();
        }, 0);
      },
      error: () => this.state.set('error')
    });

    this.reviewService.listForProduct(id).subscribe({
      next: (res) => { this.reviews.set(res.data); this.reviewsState.set(res.data.length ? 'success' : 'empty'); },
      error: () => this.reviewsState.set('error')
    });
  }

  private playEntrance(): void {
    const box = this.buyBox?.nativeElement;
    if (!box || !this.motion.canAnimate()) return;
    const gallery = this.mainSwiperEl?.nativeElement.closest('.pd-gallery');
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (gallery) {
      tl.fromTo(gallery, { opacity: 0, scale: 0.94, x: -30 }, { opacity: 1, scale: 1, x: 0, duration: 1.1, clearProps: 'transform' });
    }
    tl.fromTo(
      Array.from(box.children),
      { opacity: 0, y: 28 },
      { opacity: 1, y: 0, duration: 0.8, stagger: 0.07, clearProps: 'transform' },
      gallery ? '-=0.9' : 0
    );
  }

  /** Mouse-follow zoom on the active gallery image (desktop only). */
  onGalleryMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || !this.motion.canAnimate()) return;
    const wrap = event.currentTarget as HTMLElement;
    const r = wrap.getBoundingClientRect();
    wrap.style.setProperty('--zoom-x', `${((event.clientX - r.left) / r.width) * 100}%`);
    wrap.style.setProperty('--zoom-y', `${((event.clientY - r.top) / r.height) * 100}%`);
    wrap.classList.add('is-zooming');
  }

  onGalleryLeave(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).classList.remove('is-zooming');
  }

  private initGallery(): void {
    const mainEl = this.mainSwiperEl?.nativeElement;
    const thumbEl = this.thumbSwiperEl?.nativeElement;
    if (!mainEl) return;

    this.thumbSwiper?.destroy(true, true);
    this.mainSwiper?.destroy(true, true);

    if (thumbEl) {
      this.thumbSwiper = new Swiper(thumbEl, {
        modules: [FreeMode],
        slidesPerView: 4.5,
        spaceBetween: 10,
        freeMode: true,
        watchSlidesProgress: true
      });
    }

    this.mainSwiper = new Swiper(mainEl, {
      modules: [Thumbs, Navigation],
      navigation: { nextEl: '.pd-gallery__next', prevEl: '.pd-gallery__prev' },
      thumbs: this.thumbSwiper ? { swiper: this.thumbSwiper } : undefined,
      speed: this.motion.canAnimate() ? 350 : 0,
      a11y: { enabled: true }
    });
  }

  productName(): string {
    const p = this.product();
    return p ? this.lang.pick(p.nameAr, p.nameEn) : '';
  }

  productDescription(): string {
    const p = this.product();
    return p ? this.lang.pick(p.descriptionAr, p.descriptionEn) ?? '' : '';
  }

  /** Return a small, recognizable icon for common supplement flavors.
   * Matching is intentionally based on the flavor text so the catalog can
   * store either Arabic or English flavor names without an extra backend field.
   */
  flavorIcon(flavor?: string | null): string {
    const value = (flavor ?? '').trim().toLocaleLowerCase();
    if (!value) return '';

    const matches = (terms: string[]) => terms.some((term) => value.includes(term));

    if (matches(['chocolate', 'choco', 'شوكولات', 'كاكاو'])) return '🍫';
    if (matches(['vanilla', 'فانيلا', 'فانيليا'])) return '🌼';
    if (matches(['strawberry', 'فراولة'])) return '🍓';
    if (matches(['banana', 'موز'])) return '🍌';
    if (matches(['caramel', 'كراميل'])) return '🍮';
    if (matches(['cookie', 'cookies', 'بسكويت', 'كوكيز'])) return '🍪';
    if (matches(['coffee', 'cafe', 'قهوة', 'نسكافيه'])) return '☕';
    if (matches(['mocha', 'موكا'])) return '☕';
    if (matches(['peanut', 'الفول السوداني', 'فول سوداني'])) return '🥜';
    if (matches(['coconut', 'جوز الهند'])) return '🥥';
    if (matches(['mango', 'مانجو'])) return '🥭';
    if (matches(['orange', 'برتقال'])) return '🍊';
    if (matches(['lemon', 'ليمون'])) return '🍋';
    if (matches(['mint', 'نعناع'])) return '🌿';
    if (matches(['blueberry', 'توت أزرق', 'توت ازرق'])) return '🫐';
    if (matches(['raspberry', 'توت العليق'])) return '🍓';
    if (matches(['grape', 'عنب'])) return '🍇';
    if (matches(['watermelon', 'بطيخ'])) return '🍉';
    if (matches(['apple', 'تفاح'])) return '🍎';
    if (matches(['cinnamon', 'قرفة'])) return '🧂';
    if (matches(['honey', 'عسل'])) return '🍯';
    if (matches(['pistachio', 'فستق'])) return '🥜';
    if (matches(['berry', 'berries', 'توت'])) return '🫐';

    return '🥤';
  }

  selectVariant(v: ProductVariant): void {
    this.selectedVariant.set(v);
  }

  get selectedStockState(): StockState {
    return this.selectedVariant()?.stockState ?? 'out_of_stock';
  }

  addToCart(): void {
    const variant = this.selectedVariant();
    if (!variant) return;

    if (!this.auth.isAuthenticated()) {
      this.toast.error(this.lang.pick('يرجى تسجيل الدخول لإضافة منتجات إلى السلة', 'Please log in to add items to your cart'));
      return;
    }

    this.addingToCart.set(true);
    this.cart.addItem({ variant: variant._id, quantity: this.quantity() }).subscribe({
      next: () => {
        this.addingToCart.set(false);
        this.toast.success(this.lang.pick('تمت الإضافة إلى السلة', 'Added to cart'));
        const activeImg = this.mainSwiperEl?.nativeElement.querySelector<HTMLElement>('.swiper-slide-active img, .swiper-slide img');
        flyToCart(activeImg);
        setTimeout(() => this.cartDrawer.open(), this.motion.canAnimate() ? 1000 : 0);
      },
      error: () => this.addingToCart.set(false)
    });
  }

  isWishlisted(): boolean {
    const p = this.product();
    if (!p) return false;
    return (this.wishlist.wishlist()?.items ?? []).some((i) => i.product === p._id);
  }

  toggleWishlist(): void {
    const p = this.product();
    if (!p) return;
    if (!this.auth.isAuthenticated()) {
      this.toast.error(this.lang.pick('يرجى تسجيل الدخول أولاً', 'Please log in first'));
      return;
    }
    const existing = (this.wishlist.wishlist()?.items ?? []).find((i) => i.product === p._id);
    if (existing) {
      this.wishlist.removeItem(existing._id).subscribe(() => this.toast.success(this.lang.pick('تمت الإزالة من المفضلة', 'Removed from wishlist')));
    } else {
      this.wishlist.addItem({ product: p._id }).subscribe(() => this.toast.success(this.lang.pick('تمت الإضافة إلى المفضلة', 'Added to wishlist')));
    }
  }

  submitReview(): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.error(this.lang.pick('يرجى تسجيل الدخول لإضافة تقييم', 'Please log in to leave a review'));
      return;
    }
    // The backend only accepts reviews from the "customer" role
    // (see backend/routes/product.routes.js -> authorize('customer')).
    if (this.auth.role() !== 'customer') {
      this.toast.error(this.lang.pick('حسابات البائعين والإدارة لا يمكنها إضافة تقييمات', 'Seller and admin accounts cannot leave reviews'));
      return;
    }
    if (!this.reviewForm.comment.trim()) return;

    this.submittingReview.set(true);
    this.reviewService.create(this.productId, {
      rating: this.reviewForm.rating,
      title: this.reviewForm.title || undefined,
      comment: this.reviewForm.comment
    }).subscribe({
      next: () => {
        this.submittingReview.set(false);
        this.reviewForm = { rating: 5, title: '', comment: '' };
        this.toast.success(this.lang.pick('شكرًا لتقييمك! سيظهر بعد المراجعة.', 'Thanks for your review! It will appear after moderation.'));
      },
      error: () => {
        this.submittingReview.set(false);
        this.toast.error(this.lang.pick('تعذر إرسال تقييمك', 'Failed to submit your review'));
      }
    });
  }
}
