import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <main class="app-container">
      <router-outlet />
    </main>
  `,
  styles: [
    `
      .app-container {
        width: 100vw;
        height: 100vh;
        display: flex;
        flex-direction: column;
        background: var(--bg-primary);
        overflow: hidden;
      }
    `,
  ],
})
export class AppComponent {
  title = 'Linux Web Emulator';
}

