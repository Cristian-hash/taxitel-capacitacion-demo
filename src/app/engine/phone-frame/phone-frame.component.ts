import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-phone-frame',
  standalone: true,
  templateUrl: './phone-frame.component.html',
  styleUrl: './phone-frame.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhoneFrameComponent {
  readonly theme = input<'light' | 'dark'>('light');
  readonly label = input<string>('Vista móvil Taxitel');
  readonly maxWidthPx = input<number | null>(null);
}
