import { ChangeDetectionStrategy, Component, OnDestroy, inject, signal, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { interval, Subject, switchMap, takeUntil, tap, startWith } from 'rxjs';
import { HyperliquidService } from './services/hyperliquid.service';
import { TelegramService } from './services/telegram.service';
import { ClearinghouseState, Position } from './models/hyperliquid.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ReactiveFormsModule, DecimalPipe],
  template: `
    <div class="bg-gray-900 text-white min-h-screen p-8 font-sans">
      <header class="text-center mb-12">
        <h1 class="text-5xl font-bold text-purple-400">Hyperliquid Monitor</h1>
        <p class="text-gray-400 mt-2">Real-time position tracking and Telegram notifications</p>
      </header>

      <main class="max-w-4xl mx-auto">
        <div class="bg-gray-800 p-6 rounded-lg shadow-lg mb-8">
          <form [formGroup]="configForm" (ngSubmit)="startMonitoring()">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label for="userAddress" class="block text-sm font-medium text-gray-300 mb-1">Wallet Address</label>
                <input id="userAddress" type="text" formControlName="userAddress"
                  class="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white focus:ring-purple-500 focus:border-purple-500"
                  placeholder="0x...">
              </div>
              <div>
                <label for="botToken" class="block text-sm font-medium text-gray-300 mb-1">Telegram Bot Token</label>
                <input id="botToken" type="password" formControlName="botToken"
                  class="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white focus:ring-purple-500 focus:border-purple-500"
                  placeholder="Your bot token">
              </div>
              <div>
                <label for="chatId" class="block text-sm font-medium text-gray-300 mb-1">Telegram Chat ID</label>
                <input id="chatId" type="text" formControlName="chatId"
                  class="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white focus:ring-purple-500 focus:border-purple-500"
                  placeholder="Your chat ID">
              </div>
            </div>
            <div class="mt-6 text-center">
              @if (!monitoring()) {
                <button type="submit" [disabled]="configForm.invalid"
                  class="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-lg transition duration-300">
                  Start Monitoring
                </button>
              } @else {
                <button type="button" (click)="stopMonitoring()"
                  class="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded-lg transition duration-300">
                  Stop Monitoring
                </button>
              }
            </div>
          </form>
          @if (error()) {
            <p class="text-red-400 mt-4 text-center">{{ error() }}</p>
          }
        </div>

        @if (state(); as data) {
          <div class="bg-gray-800 p-6 rounded-lg shadow-lg">
            <h2 class="text-2xl font-semibold mb-4 text-purple-300">Account Summary</h2>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div class="bg-gray-700 p-4 rounded-lg">
                <p class="text-sm text-gray-400">Account Value</p>
                <p class="text-xl font-bold">{{ data.marginSummary.accountValue | number:'1.2-2' }} USD</p>
              </div>
              <div class="bg-gray-700 p-4 rounded-lg">
                <p class="text-sm text-gray-400">Total Margin Used</p>
                <p class="text-xl font-bold">{{ data.marginSummary.totalMarginUsed | number:'1.2-2' }} USD</p>
              </div>
              <div class="bg-gray-700 p-4 rounded-lg">
                <p class="text-sm text-gray-400">Total Position Value</p>
                <p class="text-xl font-bold">{{ data.marginSummary.totalNtlPos | number:'1.2-2' }} USD</p>
              </div>
              <div class="bg-gray-700 p-4 rounded-lg">
                <p class="text-sm text-gray-400">Withdrawable</p>
                <p class="text-xl font-bold">{{ data.withdrawablable | number:'1.2-2' }} USD</p>
              </div>
            </div>

            <h2 class="text-2xl font-semibold mt-8 mb-4 text-purple-300">Positions ({{ data.assetPositions.length }})</h2>
            <div class="overflow-x-auto">
              <table class="w-full text-left">
                <thead class="bg-gray-700">
                  <tr>
                    <th class="p-3">Asset</th>
                    <th class="p-3">Size</th>
                    <th class="p-3">Entry Price</th>
                    <th class="p-3">Unrealized PnL</th>
                    <th class="p-3">Leverage</th>
                    <th class="p-3">Margin Used</th>
                    <th class="p-3">Liq. Price</th>
                  </tr>
                </thead>
                <tbody>
                  @for (pos of data.assetPositions; track pos.position.coin) {
                    <tr class="border-b border-gray-700 hover:bg-gray-600/50" [class.text-green-400]="isProfitable(pos.position)" [class.text-red-400]="!isProfitable(pos.position)">
                      <td class="p-3 font-bold">{{ pos.position.coin }}</td>
                      <td class="p-3">{{ pos.position.szi | number:'1.2-4' }}</td>
                      <td class="p-3">{{ pos.position.entryPx | number:'1.2-2' }}</td>
                      <td class="p-3">{{ pos.position.unrealizedPnl | number:'1.2-2' }}</td>
                      <td class="p-3">{{ pos.position.leverage.value }}x ({{ pos.position.leverage.type }})</td>
                      <td class="p-3">{{ pos.position.marginUsed | number:'1.2-2' }}</td>
                      <td class="p-3">{{ pos.position.liquidationPx | number:'1.2-2' }}</td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="7" class="text-center p-6 text-gray-400">No open positions.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else if (loading()) {
            <div class="text-center p-8">
                <p class="text-lg">Loading account data...</p>
            </div>
        }
      </main>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent implements OnInit, OnDestroy {
  private hyperliquidService = inject(HyperliquidService);
  private telegramService = inject(TelegramService);
  private destroy$ = new Subject<void>();
  private previousState: ClearinghouseState | null = null;
  private readonly POLLING_INTERVAL_MS = 30000; // 30 seconds
  private readonly CONFIG_KEY = 'hyperliquid_monitor_config';

  configForm: FormGroup;

  state = signal<ClearinghouseState | null>(null);
  loading = signal(false);
  monitoring = signal(false);
  error = signal<string | null>(null);

  constructor() {
    this.configForm = new FormGroup({
      userAddress: new FormControl('', [Validators.required, Validators.pattern('^0x[a-fA-F0-9]{40}$')]),
      botToken: new FormControl('', Validators.required),
      chatId: new FormControl('', Validators.required),
    });
  }

  ngOnInit(): void {
    this.loadConfigAndStartMonitoring();
  }
  
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadConfigAndStartMonitoring(): void {
    const savedConfig = localStorage.getItem(this.CONFIG_KEY);
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig);
        this.configForm.patchValue(config);
        
        if (this.configForm.valid) {
          this.startMonitoring();
        } else {
          localStorage.removeItem(this.CONFIG_KEY);
        }
      } catch (e) {
        console.error("Failed to parse saved config:", e);
        localStorage.removeItem(this.CONFIG_KEY);
      }
    }
  }

  startMonitoring(): void {
    if (this.configForm.invalid || this.monitoring()) {
      return;
    }
    
    const config = this.configForm.getRawValue();
    localStorage.setItem(this.CONFIG_KEY, JSON.stringify(config));

    this.monitoring.set(true);
    this.error.set(null);
    this.state.set(null);
    this.previousState = null; // Ensure a clean slate for comparisons
    this.configForm.disable();

    const { userAddress, botToken, chatId } = config;

    interval(this.POLLING_INTERVAL_MS)
      .pipe(
        startWith(0), // emit immediately for initial fetch
        tap(() => this.loading.set(true)),
        switchMap(() => this.hyperliquidService.getUserState(userAddress)),
        takeUntil(this.destroy$),
      )
      .subscribe({
        next: (currentState) => {
          if (!this.previousState) { // First fetch
             const message = `🚀 Monitoring started for address: <code>${userAddress}</code>`;
             this.telegramService.sendMessage(botToken, chatId, message).subscribe();
          } else {
             this.checkForChangesAndNotify(currentState, botToken, chatId);
          }
          this.state.set(currentState);
          // Deep copy for next comparison
          this.previousState = JSON.parse(JSON.stringify(currentState)); 
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Error fetching user state:', err);
          this.error.set('Failed to fetch data. Please check the wallet address and your connection.');
          this.loading.set(false);
          this.stopMonitoring();
        },
      });
  }

  stopMonitoring(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroy$ = new Subject<void>(); // Re-create for the next start

    this.monitoring.set(false);
    this.configForm.enable();
    localStorage.removeItem(this.CONFIG_KEY);
    this.previousState = null;
    this.state.set(null);
    this.error.set(null);
  }

  private checkForChangesAndNotify(currentState: ClearinghouseState, botToken: string, chatId: string): void {
    if (!this.previousState) {
      return;
    }

    const notifications: string[] = [];
    const currentPositions = new Map(currentState.assetPositions.map(p => [p.position.coin, p.position]));
    const previousPositions = new Map(this.previousState.assetPositions.map(p => [p.position.coin, p.position]));
    
    // Check for new or modified positions
    currentPositions.forEach((currentPos, coin) => {
      const previousPos = previousPositions.get(coin);
      if (!previousPos) {
        notifications.push(`✅ <b>New Position Opened:</b> ${coin} | Size: ${Number(currentPos.szi).toFixed(4)}`);
      } else {
        if (Math.abs(Number(currentPos.szi) - Number(previousPos.szi)) > 1e-9) {
           notifications.push(`🔄 <b>Position Updated:</b> ${coin} | Old Size: ${Number(previousPos.szi).toFixed(4)} -> New Size: ${Number(currentPos.szi).toFixed(4)}`);
        }
      }
    });

    // Check for closed positions
    previousPositions.forEach((_, coin) => {
      if (!currentPositions.has(coin)) {
        notifications.push(`❌ <b>Position Closed:</b> ${coin}`);
      }
    });

    if (notifications.length > 0) {
      const message = notifications.join('\\n');
      this.telegramService.sendMessage(botToken, chatId, message).subscribe();
    }
  }

  isProfitable(position: Position): boolean {
    return parseFloat(position.unrealizedPnl) >= 0;
  }
}
