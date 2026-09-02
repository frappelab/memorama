import { Component } from '@angular/core';
import { PartidaHistorial, StorageService } from '../service/storage';

type Card = {
  id: number;
  key: string;
  emoji: string;
  revealed: boolean;
  matched: boolean;
}

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage {

  public alertButtons = [{
    text: 'OK', handler: (data: any) => {
      console.log(data.nombre);
      //llega lo que hya en el input;
    }
  }];
  
  public alertInputs = [
    {
      name: "nombre",
      placeholder: 'Nombre'
    }
  ];

  pairs = 4;
  emojis = [
    'CO', 'US', 'BR', 'AL',
    'MX', 'ES', 'FR', 'JP',
    'PE', 'CH', 'AW', 'CA',
    'AX', 'BF', 'BB', 'BE'
  ]

  cards: Card[] = [];
  firstPick: Card | null = null;
  secondPick: Card | null = null;
  boardLocked = false;
  attempts: number = 0;
  matches: number = 0;
  bestAttemps: number = 0;
  history: PartidaHistorial[] = [];
  isHistoryOpen = false;

  constructor(private storageService: StorageService) { }

  async ngOnInit() {
    await this.storageService.init();
    this.bestAttemps = await this.storageService.getBetsAttempts();
    this.newGame();
  }

  newGame() {
    this.attempts = 0;
    this.matches = 0;
    this.firstPick = null;
    this.secondPick = null;
    this.boardLocked = false;
    const selected: string[] = this.emojis.slice(0, this.pairs);

    const deck: Card[] = selected.flatMap<Card>((e: string, i: number) => ([
      { id: i * 2, key: 'k' + i, emoji: e, revealed: false, matched: false },
      { id: i * 2 + 1, key: 'k' + i, emoji: e, revealed: false, matched: false }
    ]));


    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    this.cards = deck;
  }

  flagUrl(code: string): string {
    return `https://flagsapi.com/${code}/flat/64.png`
  }

  onCardClick(card: Card) {
    if (card.revealed || card.matched) {
      return;
    }

    card.revealed = true;

    if (!this.firstPick) {
      this.firstPick = card;
      return;
    }


    if (!this.secondPick) {
      this.secondPick = card;
      this.attempts++;

      this.boardLocked = true;

      const match = this.firstPick.key === this.secondPick.key;

      if (match) {
        this.firstPick.matched = true;
        this.secondPick.matched = true;
        this.matches++;
        this.resetPick();
        if (this.finished) {
          this.onGameFinish()
        }
      } else {

        setTimeout(() => {
          if (this.firstPick) this.firstPick.revealed = false;
          if (this.secondPick) this.secondPick.revealed = false;
          this.resetPick()
        }, 800)
      }
    }
  }

  private async onGameFinish() {
    await this.storageService.saveHistory({
      fecha: new Date().toISOString(),
      attempts: this.attempts,
      win: true
    });
    const isRecord = await this.storageService.saveBestAttemptsIfRecord(this.attempts);
    if (isRecord) {
      this.bestAttemps = this.attempts;
    }
  }

  resetPick() {
    this.firstPick = null;
    this.secondPick = null;
    this.boardLocked = false;
  }

  async openHistory() {
    this.history = await this.storageService.getHistory();
    this.isHistoryOpen = true;
  }

  closeHistory() {
    this.isHistoryOpen = false;
  }

  get finished() {
    return this.matches === this.pairs;
  }
}
