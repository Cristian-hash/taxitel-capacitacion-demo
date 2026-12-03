import { TestBed } from '@angular/core/testing';
import { Highlight } from '../../core/models';
import {
  HighlightOverlayComponent,
  resolveEffectiveHighlightKind,
} from './highlight-overlay.component';

describe('HighlightOverlayComponent', () => {
  const sampleHighlights: readonly Highlight[] = [
    {
      id: 'hl-box',
      kind: 'box',
      rect: { x: 10, y: 20, w: 30, h: 15 },
      color: 'red',
      badgeNumber: 1,
      label: 'Botón',
    },
    {
      id: 'hl-arrow',
      kind: 'arrow',
      rect: { x: 80, y: 90, w: 35, h: 20 },
      color: 'green',
    },
    {
      id: 'hl-badge',
      kind: 'badge-only',
      rect: { x: 5, y: 5, w: 10, h: 10 },
      badgeNumber: 2,
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HighlightOverlayComponent],
    });
  });

  it('resolves highlight kinds according to DA-06 annotationsBaked rule', () => {
    expect(resolveEffectiveHighlightKind('box', false)).toBe('box');
    expect(resolveEffectiveHighlightKind('arrow', false)).toBe('arrow');
    expect(resolveEffectiveHighlightKind('box', true)).toBe('pulse-halo');
    expect(resolveEffectiveHighlightKind('arrow', true)).toBe('pulse-halo');
    expect(resolveEffectiveHighlightKind('badge-only', true)).toBe('badge-only');
  });

  it('positions highlights with clamped percentage styles and transforms baked kinds', () => {
    const fixture = TestBed.createComponent(HighlightOverlayComponent);
    fixture.componentRef.setInput('highlights', sampleHighlights);
    fixture.componentRef.setInput('annotationsBaked', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const first = el.querySelector('[data-highlight-id="hl-box"]') as HTMLElement;
    const second = el.querySelector('[data-highlight-id="hl-arrow"]') as HTMLElement;
    const third = el.querySelector('[data-highlight-id="hl-badge"]') as HTMLElement;

    expect(first.getAttribute('data-kind')).toBe('pulse-halo');
    expect(first.style.left).toBe('10%');
    expect(first.style.top).toBe('20%');
    expect(first.style.width).toBe('30%');
    expect(first.style.height).toBe('15%');
    expect(first.querySelector('.hl-badge')?.textContent?.trim()).toBe('1');
    expect(first.querySelector('.hl-label')).toBeNull();

    expect(second.getAttribute('data-kind')).toBe('pulse-halo');
    expect(second.classList.contains('hl-color--green')).toBe(true);
    expect(second.style.width).toBe('20%');
    expect(second.style.height).toBe('10%');

    expect(third.getAttribute('data-kind')).toBe('badge-only');
  });
});
