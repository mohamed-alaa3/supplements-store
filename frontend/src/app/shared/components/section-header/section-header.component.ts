import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SplitTextDirective } from '../../../core/motion/split-text.directive';

@Component({
  selector: 'app-section-header',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe, SplitTextDirective],
  templateUrl: './section-header.component.html',
  styleUrl: './section-header.component.scss'
})
export class SectionHeaderComponent {
  @Input() title = '';
  @Input() eyebrow?: string;
  @Input() seeAllLink?: string;
}
