import { CommonModule } from "@angular/common";
import {
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from "@angular/core";

import { RouterLink } from "@angular/router";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Swiper from "swiper";
import { Autoplay, Pagination, Navigation } from "swiper/modules";

import { ProductListItem, Category, Bundle, Banner } from "../../core/models";

import { ProductService } from "../../core/services/product.service";
import { CategoryService } from "../../core/services/category.service";
import { BundleService } from "../../core/services/bundle.service";
import { BannerService } from "../../core/services/banner.service";
import { WishlistService } from "../../core/services/wishlist.service";
import { LanguageService } from "../../core/services/language.service";
import { MotionService } from "../../core/services/motion.service";
import { ToastService } from "../../core/services/toast.service";
import { AuthService } from "../../core/services/auth.service";

import { TranslatePipe } from "../../core/i18n/translate.pipe";
import { RevealDirective } from "../../core/motion/reveal.directive";
import { MagneticDirective } from "../../core/motion/magnetic.directive";
import { CountUpDirective } from "../../core/motion/count-up.directive";
import { TiltDirective } from "../../core/motion/tilt.directive";
import { SplitTextDirective } from "../../core/motion/split-text.directive";
import { ScrollHighlightDirective } from "../../core/motion/scroll-highlight.directive";
import { SpotlightDirective } from "../../core/motion/spotlight.directive";
import { SmoothScrollService } from "../../core/motion/smooth-scroll.service";

gsap.registerPlugin(ScrollTrigger);

import { ProductCardComponent } from "../../shared/components/product-card/product-card.component";
import { SectionHeaderComponent } from "../../shared/components/section-header/section-header.component";
import { LoadingSkeletonComponent } from "../../shared/components/loading-skeleton/loading-skeleton.component";
import { EmptyStateComponent } from "../../shared/components/empty-state/empty-state.component";
import { MediaUrlPipe } from "../../core/pipes/media-url.pipe";

type AsyncState = "loading" | "success" | "empty" | "error";

@Component({
  selector: "app-home",
  standalone: true,

  imports: [
    CommonModule,
    RouterLink,
    TranslatePipe,
    RevealDirective,
    MagneticDirective,
    CountUpDirective,
    TiltDirective,
    SplitTextDirective,
    ScrollHighlightDirective,
    SpotlightDirective,
    ProductCardComponent,
    SectionHeaderComponent,
    LoadingSkeletonComponent,
    EmptyStateComponent,
    MediaUrlPipe,
  ],

  templateUrl: "./home.component.html",
  styleUrl: "./home.component.scss",
})
export class HomeComponent implements OnInit, OnDestroy {
  @ViewChild("heroEyebrow")
  heroEyebrow?: ElementRef<HTMLElement>;

  @ViewChild("heroTitle")
  heroTitle?: ElementRef<HTMLElement>;

  @ViewChild("heroSubtitle")
  heroSubtitle?: ElementRef<HTMLElement>;

  @ViewChild("heroCta")
  heroCta?: ElementRef<HTMLElement>;

  @ViewChild("heroMedia")
  heroMedia?: ElementRef<HTMLElement>;

  @ViewChild("heroSection")
  heroSection?: ElementRef<HTMLElement>;

  @ViewChild("bannerSwiperEl")
  bannerSwiperEl?: ElementRef<HTMLElement>;

  @ViewChild("heroCopy") heroCopy?: ElementRef<HTMLElement>;
  @ViewChild("heroStage") heroStage?: ElementRef<HTMLElement>;
  @ViewChild("heroBackword") heroBackword?: ElementRef<HTMLElement>;
  @ViewChild("heroProof") heroProof?: ElementRef<HTMLElement>;
  @ViewChild("manifesto") manifesto?: ElementRef<HTMLElement>;
  @ViewChild("goalsSection") goalsSection?: ElementRef<HTMLElement>;
  @ViewChild("goalsPin") goalsPin?: ElementRef<HTMLElement>;
  @ViewChild("goalsTrack") goalsTrack?: ElementRef<HTMLElement>;
  @ViewChild("goalsProgress") goalsProgress?: ElementRef<HTMLElement>;
  @ViewChild("bannersFrame") bannersFrame?: ElementRef<HTMLElement>;
  @ViewChild("stack") stack?: ElementRef<HTMLElement>;

  /* ------------------------------------------------------------------------
     State
  ------------------------------------------------------------------------ */

  banners = signal<Banner[]>([]);
  bannerState = signal<AsyncState>("loading");

  featured = signal<ProductListItem[]>([]);
  featuredState = signal<AsyncState>("loading");

  bestSellers = signal<ProductListItem[]>([]);
  bestSellersState = signal<AsyncState>("loading");

  categories = signal<Category[]>([]);
  categoriesState = signal<AsyncState>("loading");

  bundles = signal<Bundle[]>([]);
  bundlesState = signal<AsyncState>("loading");

  private bannerSwiper?: Swiper;
  private zone = inject(NgZone);
  private smooth = inject(SmoothScrollService);
  private heroCtx?: gsap.Context;
  private goalsCtx?: gsap.MatchMedia;
  private bannersCtx?: gsap.Context;
  private stackCtx?: gsap.Context;

  readonly activeTab = signal<"featured" | "best">("featured");
  readonly activeState = computed(() =>
    this.activeTab() === "featured" ? this.featuredState() : this.bestSellersState(),
  );
  readonly activeProducts = computed(() =>
    this.activeTab() === "featured" ? this.featured() : this.bestSellers(),
  );
  readonly codeCopied = signal(false);

  readonly avatars = [
    "linear-gradient(135deg,#ff7a18,#ff3d7f)",
    "linear-gradient(135deg,#5ee1ff,#7c4dff)",
    "linear-gradient(135deg,#3ddc84,#0a9bc4)",
    "linear-gradient(135deg,#ffb020,#ff6324)",
  ];

  readonly tickerWords = computed(() =>
    this.lang.lang() === "ar"
      ? ["بروتين", "كرياتين", "طاقة", "تعافي", "ضخامة", "تنشيف", "فيتامينات", "أداء"]
      : ["Protein", "Creatine", "Energy", "Recovery", "Mass", "Cutting", "Vitamins", "Performance"],
  );

  readonly manifestoText = computed(() =>
    this.lang.pick(
      "إحنا مش مجرد متجر. كل عبوة عندنا جاية من الموزع الرسمي، مختومة ومتحقق منها، علشان كل جرام تاخده يقربك خطوة من هدفك — من غير غش ومن غير حظ.",
      "We are not just another store. Every tub we ship comes straight from the official distributor, sealed and batch-verified, so every gram you take moves you closer to your goal — no fakes, no guesswork.",
    ),
  );

  /** Hero headline split into lines so each can slide up from a mask. */
  readonly heroLines = computed(() =>
    this.lang.lang() === "ar"
      ? ["تمرّن بقوة.", "تعافَ بذكاء."]
      : ["Train hard.", "Recover smart."],
  );

  /** Up to three real product shots float in the hero stage. */
  readonly heroProducts = computed(() =>
    [...this.featured(), ...this.bestSellers()]
      .filter((p, i, all) => !!p.primaryImageUrl && all.findIndex((x) => x._id === p._id) === i)
      .slice(0, 3),
  );

  readonly marqueeBrands = [
    "Optimum Nutrition",
    "Dymatize",
    "MuscleTech",
    "BSN",
    "Rule 1",
    "Applied Nutrition",
    "BioTechUSA",
    "Scitec Nutrition",
    "Myprotein",
    "Xtend",
    "Quest",
    "Barebells",
    "NOW Foods",
    "Solgar",
  ];

  readonly features = [
    {
      icon: "🛡️",
      titleEn: "100% authentic",
      titleAr: "أصلي 100%",
      bodyEn: "Sourced from official distributors, every tub sealed and batch-verified.",
      bodyAr: "من الموزعين الرسميين مباشرة، كل عبوة مختومة ومتحقق من تشغيلتها.",
    },
    {
      icon: "🚚",
      titleEn: "Fast delivery",
      titleAr: "توصيل سريع",
      bodyEn: "48-hour delivery across Egypt, free on orders over 1,500 EGP.",
      bodyAr: "توصيل خلال 48 ساعة لكل المحافظات، ومجاني للطلبات فوق 1500 جنيه.",
    },
    {
      icon: "💵",
      titleEn: "Cash on delivery",
      titleAr: "الدفع عند الاستلام",
      bodyEn: "Pay when your order arrives — no card needed.",
      bodyAr: "ادفع لما طلبك يوصلك، من غير أي كارت.",
    },
    {
      icon: "🧪",
      titleEn: "Expert advice",
      titleAr: "نصيحة متخصصة",
      bodyEn: "Not sure what to stack? Our coaches help you build the right plan.",
      bodyAr: "مش عارف تختار إيه؟ مدربينا يساعدوك تختار المناسب لهدفك.",
    },
  ];

  /* ------------------------------------------------------------------------
     Hero pointer parallax — writes --mx/--my (-1..1) on the hero section;
     CSS layers translate by different depths for a 3D feel.
  ------------------------------------------------------------------------ */

  onHeroPointer(event: PointerEvent): void {
    if (event.pointerType !== "mouse" || !this.motion.canAnimate()) return;
    const el = this.heroSection?.nativeElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", (((event.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--my", (((event.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  }

  resetHeroPointer(): void {
    const el = this.heroSection?.nativeElement;
    el?.style.setProperty("--mx", "0");
    el?.style.setProperty("--my", "0");
  }

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private bundleService: BundleService,
    private bannerService: BannerService,
    public wishlist: WishlistService,
    public lang: LanguageService,
    private motion: MotionService,
    private toast: ToastService,
    public auth: AuthService,
  ) {}

  /* ------------------------------------------------------------------------
     Lifecycle
  ------------------------------------------------------------------------ */

  ngOnInit(): void {
    this.loadBanners();
    this.loadFeatured();
    this.loadBestSellers();
    this.loadCategories();
    this.loadBundles();

    if (this.auth.isAuthenticated()) {
      this.wishlist.refresh().subscribe();
    }

    setTimeout(() => {
      this.playHeroEntrance();
      this.setupHeroScroll();
    }, 0);
  }

  ngOnDestroy(): void {
    this.heroCtx?.revert();
    this.goalsCtx?.revert();
    this.bannersCtx?.revert();
    this.stackCtx?.revert();
    if (this.bannerSwiper) {
      this.bannerSwiper.destroy(true, true);
      this.bannerSwiper = undefined;
    }
  }

  /* ------------------------------------------------------------------------
     Hero animation
  ------------------------------------------------------------------------ */

  private playHeroEntrance(): void {
    const nodes = [
      this.heroEyebrow,
      this.heroTitle,
      this.heroSubtitle,
      this.heroCta,
      this.heroProof,
      this.heroMedia,
    ]
      .map((ref) => ref?.nativeElement)
      .filter(Boolean) as HTMLElement[];

    if (!nodes.length) {
      return;
    }

    if (!this.motion.canAnimate()) {
      gsap.set(nodes, {
        opacity: 1,
        y: 0,
        scale: 1,
      });

      return;
    }

    const tl = gsap.timeline({
      defaults: {
        ease: "power3.out",
      },
    });

    gsap.set(nodes, {
      opacity: 0,
    });

    if (this.heroEyebrow) {
      tl.fromTo(
        this.heroEyebrow.nativeElement,
        { y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
        },
      );
    }

    if (this.heroTitle) {
      const title = this.heroTitle.nativeElement;
      tl.set(title, { opacity: 1 }, "-=0.25");
      tl.fromTo(
        title.querySelectorAll(".hero__line-inner"),
        { yPercent: 110, rotate: 4 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 1,
          stagger: 0.12,
          ease: "expo.out",
        },
        "<",
      );
    }

    if (this.heroSubtitle) {
      tl.fromTo(
        this.heroSubtitle.nativeElement,
        { y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
        },
        "-=0.4",
      );
    }

    if (this.heroCta) {
      tl.fromTo(
        this.heroCta.nativeElement,
        { y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
        },
        "-=0.35",
      );
    }

    if (this.heroProof) {
      tl.fromTo(this.heroProof.nativeElement, { y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, "-=0.3");
    }

    if (this.heroMedia) {
      tl.fromTo(
        this.heroMedia.nativeElement,
        {
          opacity: 0,
          scale: 0.85,
          rotate: -4,
        },
        {
          opacity: 1,
          scale: 1,
          rotate: 0,
          duration: 1.3,
          ease: "elastic.out(1, 0.75)",
        },
        "-=1.1",
      );
    }
  }

  /* ------------------------------------------------------------------------
     Scroll-driven scenes (GSAP ScrollTrigger)
  ------------------------------------------------------------------------ */

  /** Hero copy drifts up and the product stage sinks/rotates while scrolling away. */
  private setupHeroScroll(): void {
    const hero = this.heroSection?.nativeElement;
    if (!hero || !this.motion.canAnimate()) return;
    this.zone.runOutsideAngular(() => {
      this.heroCtx = gsap.context(() => {
        const trigger = { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 };
        if (this.heroCopy) gsap.to(this.heroCopy.nativeElement, { yPercent: -18, opacity: 0.2, ease: "none", scrollTrigger: trigger });
        if (this.heroStage) gsap.to(this.heroStage.nativeElement, { yPercent: 22, scale: 0.86, rotate: -6, ease: "none", scrollTrigger: trigger });
        if (this.heroBackword) {
          const dir = this.lang.lang() === "ar" ? 1 : -1;
          gsap.fromTo(this.heroBackword.nativeElement, { xPercent: 0 }, { xPercent: 22 * dir, ease: "none", scrollTrigger: { ...trigger, start: "top bottom" } });
        }
      }, hero);
    });
  }

  /** Desktop: pin the categories section and translate the rail horizontally. */
  private setupGoals(): void {
    const section = this.goalsSection?.nativeElement;
    const pin = this.goalsPin?.nativeElement;
    const track = this.goalsTrack?.nativeElement;
    if (!section || !pin || !track || !this.motion.canAnimate()) return;

    this.goalsCtx?.revert();
    this.zone.runOutsideAngular(() => {
      this.goalsCtx = gsap.matchMedia();
      this.goalsCtx.add("(min-width: 900px)", () => {
        const rtl = document.documentElement.dir === "rtl";
        const distance = () => Math.max(0, track.scrollWidth - track.clientWidth);
        gsap.to(track, {
          x: () => (rtl ? distance() : -distance()),
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: () => "+=" + distance(),
            pin: true,
            scrub: 0.8,
            refreshPriority: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              this.goalsProgress?.nativeElement.style.setProperty("transform", `scaleX(${self.progress.toFixed(3)})`);
            },
          },
        });
        gsap.from(track.querySelectorAll(".goal-card"), {
          yPercent: 30,
          rotate: rtl ? -4 : 4,
          opacity: 0,
          stagger: 0.08,
          duration: 1,
          ease: "expo.out",
          scrollTrigger: { trigger: pin, start: "top 75%", once: true },
        });
      });
      ScrollTrigger.sort();
      this.smooth.refresh();
    });
  }

  /** Banner frame opens from a rounded inset to full width as it enters. */
  private setupBannerReveal(): void {
    const frame = this.bannersFrame?.nativeElement;
    if (!frame || !this.motion.canAnimate()) return;
    this.bannersCtx?.revert();
    this.zone.runOutsideAngular(() => {
      this.bannersCtx = gsap.context(() => {
        gsap.fromTo(
          frame,
          { clipPath: "inset(6% 10% 6% 10% round 48px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 32px)",
            ease: "none",
            scrollTrigger: { trigger: frame, start: "top bottom", end: "top 25%", scrub: 0.6 },
          },
        );
        gsap.fromTo(
          frame.querySelectorAll(".hero-banner-slide img"),
          { scale: 1.25 },
          { scale: 1, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true } },
        );
      }, frame);
      this.smooth.refresh();
    });
  }

  /** Each bundle card shrinks and dims as the next one slides over it. */
  private setupStack(): void {
    const stack = this.stack?.nativeElement;
    if (!stack || !this.motion.canAnimate()) return;
    this.stackCtx?.revert();
    this.zone.runOutsideAngular(() => {
      this.stackCtx = gsap.context(() => {
        const cards = gsap.utils.toArray<HTMLElement>(".stack-card", stack);
        cards.forEach((card, i) => {
          const next = cards[i + 1];
          if (!next) return;
          gsap.to(card, {
            scale: 0.9 + i * 0.02,
            filter: "brightness(0.55)",
            ease: "none",
            scrollTrigger: { trigger: next, start: "top 85%", end: "top 20%", scrub: true },
          });
        });
      }, stack);
      this.smooth.refresh();
    });
  }

  scrollToManifesto(): void {
    const el = this.manifesto?.nativeElement;
    if (el) this.smooth.scrollTo(el, -80);
  }

  copyCode(): void {
    navigator.clipboard?.writeText("WELCOME10").catch(() => undefined);
    this.codeCopied.set(true);
    setTimeout(() => this.codeCopied.set(false), 2200);
  }

  /* ------------------------------------------------------------------------
     Banners
  ------------------------------------------------------------------------ */

  private loadBanners(): void {
    this.bannerService.list().subscribe({
      next: (res) => {
        this.banners.set(res.data);

        this.bannerState.set(res.data.length ? "success" : "empty");

        if (res.data.length) {
          setTimeout(() => {
            this.initBannerSwiper();
            this.setupBannerReveal();
          }, 0);
        }
      },

      error: () => {
        this.bannerState.set("error");
      },
    });
  }

  private initBannerSwiper(): void {
    const el = this.bannerSwiperEl?.nativeElement;

    if (!el) {
      return;
    }

    this.bannerSwiper?.destroy(true, true);

    this.bannerSwiper = new Swiper(el, {
      modules: [Autoplay, Pagination, Navigation],

      loop: this.banners().length > 1,

      autoplay: this.motion.canAnimate()
        ? {
            delay: 5500,
            disableOnInteraction: false,
          }
        : false,

      speed: 700,

      pagination: {
        el: ".hero-banners__pagination",
        clickable: true,
      },

      navigation: {
        nextEl: ".hero-banners__next",
        prevEl: ".hero-banners__prev",
      },

      a11y: {
        enabled: true,
      },

      observer: true,
      observeParents: true,
    });
  }

  /* ------------------------------------------------------------------------
     Featured
  ------------------------------------------------------------------------ */

  private loadFeatured(): void {
    this.productService
      .list({
        featured: true,
        limit: 8,
        sort: "newest",
      })
      .subscribe({
        next: (res) => {
          this.featured.set(res.data);

          this.featuredState.set(res.data.length ? "success" : "empty");
        },

        error: () => {
          this.featuredState.set("error");
        },
      });
  }

  /* ------------------------------------------------------------------------
     Best Sellers
  ------------------------------------------------------------------------ */

  private loadBestSellers(): void {
    this.productService
      .list({
        bestSeller: true,
        limit: 8,
        sort: "rating",
      })
      .subscribe({
        next: (res) => {
          this.bestSellers.set(res.data);

          this.bestSellersState.set(res.data.length ? "success" : "empty");
        },

        error: () => {
          this.bestSellersState.set("error");
        },
      });
  }

  /* ------------------------------------------------------------------------
     Categories
  ------------------------------------------------------------------------ */

  private loadCategories(): void {
    this.categoryService.list().subscribe({
      next: (res) => {
        this.categories.set(res.data.slice(0, 8));

        this.categoriesState.set(res.data.length ? "success" : "empty");
        if (res.data.length) setTimeout(() => this.setupGoals(), 0);
      },

      error: () => {
        this.categoriesState.set("error");
      },
    });
  }

  /* ------------------------------------------------------------------------
     Bundles
  ------------------------------------------------------------------------ */

  private loadBundles(): void {
    this.bundleService.list().subscribe({
      next: (res) => {
        this.bundles.set(res.data.slice(0, 4));

        this.bundlesState.set(res.data.length ? "success" : "empty");
        if (res.data.length) setTimeout(() => this.setupStack(), 0);
      },

      error: () => {
        this.bundlesState.set("error");
      },
    });
  }

  /* ------------------------------------------------------------------------
     Retry
  ------------------------------------------------------------------------ */

  retryFeatured(): void {
    this.featuredState.set("loading");
    this.loadFeatured();
  }

  retryBestSellers(): void {
    this.bestSellersState.set("loading");
    this.loadBestSellers();
  }

  retryCategories(): void {
    this.categoriesState.set("loading");
    this.loadCategories();
  }

  retryBundles(): void {
    this.bundlesState.set("loading");
    this.loadBundles();
  }

  retryBanners(): void {
    this.bannerState.set("loading");
    this.loadBanners();
  }

  /* ------------------------------------------------------------------------
     Wishlist
  ------------------------------------------------------------------------ */

  isWishlisted(productId: string): boolean {
    return (this.wishlist.wishlist()?.items ?? []).some(
      (item) => item.product === productId,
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
      (item) => item.product === product._id,
    );

    if (existing) {
      this.wishlist.removeItem(existing._id).subscribe(() => {
        this.toast.success(
          this.lang.pick("تمت الإزالة من المفضلة", "Removed from wishlist"),
        );
      });
    } else {
      this.wishlist
        .addItem({
          product: product._id,
        })
        .subscribe(() => {
          this.toast.success(
            this.lang.pick("تمت الإضافة إلى المفضلة", "Added to wishlist"),
          );
        });
    }
  }

  /* ------------------------------------------------------------------------
     Localization
  ------------------------------------------------------------------------ */

  bundleName(bundle: Bundle): string {
    return this.lang.pick(bundle.nameAr, bundle.nameEn);
  }

  categoryName(category: Category): string {
    return this.lang.pick(category.nameAr, category.nameEn);
  }

  bannerTitle(banner: Banner): string {
    return this.lang.pick(banner.titleAr, banner.titleEn);
  }

  bannerSubtitle(banner: Banner): string {
    return this.lang.pick(banner.subtitleAr, banner.subtitleEn) ?? "";
  }
}
