import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LanguageService } from '../../../core/services/language.service';
import { RevealDirective } from '../../../core/motion/reveal.directive';
import { CountUpDirective } from '../../../core/motion/count-up.directive';
import { MagneticDirective } from '../../../core/motion/magnetic.directive';
import { SpotlightDirective } from '../../../core/motion/spotlight.directive';
import { ScrollHighlightDirective } from '../../../core/motion/scroll-highlight.directive';
import { PageHeroComponent } from '../../../shared/components/page-hero/page-hero.component';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [PageHeroComponent, RouterLink, TranslatePipe, RevealDirective, CountUpDirective, MagneticDirective, SpotlightDirective, ScrollHighlightDirective],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss'
})
export class AboutComponent {
  readonly stats = [
    { value: 25000, suffix: '+', en: 'athletes served', ar: 'رياضي خدمناه' },
    { value: 24, suffix: '', en: 'official brands', ar: 'براند رسمي' },
    { value: 27, suffix: '', en: 'governorates covered', ar: 'محافظة بنوصلها' },
    { value: 48, suffix: 'h', en: 'max delivery time', ar: 'أقصى وقت توصيل' }
  ];

  readonly values = [
    {
      en: 'Authentic, always', ar: 'أصلي دايمًا',
      bodyEn: 'Straight from official distributors. Every tub is sealed and every batch is traceable.',
      bodyAr: 'من الموزع الرسمي مباشرة. كل عبوة مختومة وكل تشغيلة ليها مصدر معروف.'
    },
    {
      en: 'Honest advice', ar: 'نصيحة بأمانة',
      bodyEn: 'We tell you what works for your goal — even when it means buying less.',
      bodyAr: 'بنقولك اللي يناسب هدفك بجد — حتى لو ده معناه إنك تشتري أقل.'
    },
    {
      en: 'Fast & simple', ar: 'سريع وسهل',
      bodyEn: 'Order in a minute, pay cash on delivery, train with it in 48 hours.',
      bodyAr: 'اطلب في دقيقة، ادفع عند الاستلام، واتمرن بيه خلال 48 ساعة.'
    }
  ];

  constructor(public lang: LanguageService) {}
}
