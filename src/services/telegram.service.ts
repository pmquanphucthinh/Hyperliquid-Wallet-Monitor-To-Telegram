import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class TelegramService {
  private http = inject(HttpClient);

  sendMessage(botToken: string, chatId: string, message: string): Observable<any> {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const body = {
      chat_id: chatId,
      text: message,
      parse_mode: 'HTML',
    };
    return this.http.post(url, body).pipe(
      catchError(error => {
        console.error('Error sending Telegram message:', error);
        return of(null); // Don't let a failed notification stop the app
      })
    );
  }
}
