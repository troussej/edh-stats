import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Commander } from 'app/models/game.model';

import { CommanderTitle } from './commander-title';

describe('CommanderTitle', () => {
  let fixture: ComponentFixture<CommanderTitle>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommanderTitle],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CommanderTitle);
    fixture.componentRef.setInput('commander', new Commander(
      'Example', '3', 'https://example.com/avatar.png', ['Tokens'], 'https://example.com/deck', 2025, undefined, 'WU',
    ));
    await fixture.whenStable();
  });

  it('preserves the full display by default', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('p-overlay-badge')).not.toBeNull();
    expect(element.textContent).toContain('Tokens');
    expect(element.querySelector('a[href="https://example.com/deck"]')).not.toBeNull();
    expect(element.firstElementChild?.classList.contains('flex-row')).toBe(true);
    expect(element.classList.contains('compact')).toBe(false);
  });

  it('shows the avatar, bracket, name and colors in small mode', () => {
    fixture.componentRef.setInput('mode', 'small');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('p-avatar img')?.getAttribute('src')).toBe('https://example.com/avatar.png');
    expect([...element.querySelectorAll('a[href="/commander/Example"]')]
      .some(link => link.textContent?.includes('Example'))).toBe(true);
    expect(element.querySelector('app-mana .ms-w')).not.toBeNull();
    expect(element.querySelector('app-mana .ms-u')).not.toBeNull();
    expect(element.querySelector('p-overlay-badge')?.textContent).toContain('3');
    expect(element.textContent).not.toContain('Tokens');
    expect(element.querySelector('a[href="https://example.com/deck"]')).toBeNull();
    expect(element.classList.contains('compact')).toBe(true);
    expect(element.firstElementChild?.classList.contains('flex-col')).toBe(true);
    expect(element.querySelector('app-mana')?.parentElement?.parentElement?.classList.contains('flex-col')).toBe(true);
  });
});
