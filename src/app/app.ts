import { Component, inject, isDevMode, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { MenubarModule } from 'primeng/menubar';
import { BreadcrumbModule } from "primeng/breadcrumb";
import { Calculator } from '@primeicons/angular';
import { MenuItem } from 'primeng/api';
import { BreakpointIndicator } from './components/breakpoint-indicator/breakpoint-indicator';

@Component({
  selector: 'app-root',
  imports: [MenubarModule, RouterOutlet, BreadcrumbModule, Calculator, RouterLink, BreakpointIndicator],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {

  protected readonly title = signal('EDH Stats');
  protected readonly isDevelopment = isDevMode();
  private router = inject(Router);
  public menuData: MenuItem[] = [];
  ngOnInit(): void {
    this.menuData = [
      {
        label: 'Home',
        icon: 'pi pi-home',
        command: () => {
          this.router.navigate(['']);
        }

      },
      {
        label: 'Commanders',
        icon: 'pi pi-shield',
        command: () => {
          this.router.navigate(['/commanders']);
        }

      },
      {
        label: 'Timeline',
        icon: 'pi pi-calendar',
        command: () => {
          this.router.navigate(['/timeline']);
        }

      },
      {
        label: 'Games',
        icon: 'pi pi-list',
        command: () => {
          this.router.navigate(['/games']);
        }

      },
      {
        label: 'Themes',
        icon: 'pi pi-palette',
        command: () => {
          this.router.navigate(['/themes']);
        }

      },
    ];
  }


}

