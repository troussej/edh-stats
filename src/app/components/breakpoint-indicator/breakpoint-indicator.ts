import { Component } from '@angular/core';

@Component({
  selector: 'app-breakpoint-indicator',
  template: `
    <span class="text-xs text-muted-color">
      Breakpoint:
      <span class="xs:hidden">base</span>
      <span class="hidden xs:inline sm:hidden">xs</span>
      <span class="hidden sm:inline md:hidden">sm</span>
      <span class="hidden md:inline lg:hidden">md</span>
      <span class="hidden lg:inline xl:hidden">lg</span>
      <span class="hidden xl:inline 2xl:hidden">xl</span>
      <span class="hidden 2xl:inline 3xl:hidden">2xl</span>
      <span class="hidden 3xl:inline">3xl</span>
    </span>
  `,
})
export class BreakpointIndicator {}
