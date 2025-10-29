import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ClearinghouseState } from '../models/hyperliquid.model';

@Injectable({
  providedIn: 'root',
})
export class HyperliquidService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'https://api.hyperliquid.xyz/info';

  getUserState(userAddress: string): Observable<ClearinghouseState> {
    const body = {
      type: 'clearinghouseState',
      user: userAddress,
    };
    return this.http.post<ClearinghouseState>(this.apiUrl, body);
  }
}
