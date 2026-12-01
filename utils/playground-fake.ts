// tslint:disable
/* eslint-disable */

function getRequestedPlayersCount(): number {
  const requested = Number(
    new URLSearchParams(window.location.search).get('players') ?? '1',
  );
  return Number.isInteger(requested) && requested > 0 ? requested : 1;
}

export class FakePlaygroundSDK {
  private isInitialized = false;
  private onGameEvent: ((event: any) => void) | null = null;
  private onPlayerPresence: ((presence: any) => void) | null = null;
  private onLobbyStatus: ((status: any) => void) | null = null;
  private onError: ((error: any) => void) | null = null;

  private lobbyId = 'fake-lobby-123';
  private gameId = 'fake-game-456';

  private myPlayerId = 'player-1';
  private isHost = true;

  private players: any[] = [];

  private channel!: BroadcastChannel;
  private joinIntervalId: any = null;
  private playersCount = 1;

  constructor() {
    const injectedPlayerId = (window as any).__PLAYER_ID__;

    if (injectedPlayerId) {
      this.myPlayerId = injectedPlayerId;
      this.isHost = injectedPlayerId === 'player-1';
      this.channel = new BroadcastChannel(`playground-lobby-${this.lobbyId}`);
      this.channel.onmessage = (event) =>
        this._handleChannelMessage(event.data);
    }
  }

  async init(
    onGameEvent: (event: any) => void,
    onPlayerPresence: (presence: any) => void,
    onLobbyStatus?: (status: any) => void,
    onError?: (error: any) => void,
  ): Promise<void> {
    if (this.isInitialized) {
      throw new Error('SDK is already initialized.');
    }

    const injectedPlayerId = (window as any).__PLAYER_ID__;

    if (!injectedPlayerId) {
      if (this._isSplitScreenEnabled()) {
        this._setupSplitScreen();
        return new Promise(() => {});
      }
    }

    this.onGameEvent = onGameEvent;
    this.onPlayerPresence = onPlayerPresence;
    if (onLobbyStatus) this.onLobbyStatus = onLobbyStatus;
    if (onError) this.onError = onError;
    this.isInitialized = true;

    const injectedPlayersCount = (window as any).__PLAYERS_COUNT__ || 1;
    this.playersCount = injectedPlayersCount;

    window.parent.postMessage({type: 'PREVIEW_READY'}, '*');

    if (this.isHost) {
      this.players = [
        this._createPlayer('player-1', 'Player 1 (Host)', true, true),
      ];
      for (let i = 2; i <= this.playersCount; i++) {
        this.players.push(
          this._createPlayer(
            `player-${i}`,
            `Player ${i} (Waiting...)`,
            false,
            false,
          ),
        );
      }

      for (const p of this.players) {
        this._triggerPresence('JOIN', p);
      }
    } else {
      this.joinIntervalId = setInterval(() => {
        this._broadcast({
          type: 'PLAYER_JOINED_REQUEST',
          playerId: this.myPlayerId,
        });
      }, 300);
    }
  }

  createLobby(callback: (lobbyInfo: any) => void): void {
    const lobbyInfo = this._getLobbyInfo('WAITING_FOR_PLAYERS');
    setTimeout(() => callback(lobbyInfo), 100);
  }

  getLobby(arg1: any, arg2?: any): void {
    let callback: (lobbyInfo: any) => void;
    if (typeof arg1 === 'function') {
      callback = arg1;
    } else {
      callback = arg2;
    }
    const lobbyInfo = this._getLobbyInfo(
      this.players.length >= 2 ? 'GAME_IN_PROGRESS' : 'WAITING_FOR_PLAYERS',
    );
    if (typeof callback === 'function') {
      setTimeout(() => callback(lobbyInfo), 100);
    }
  }

  updatePlayerPresence(arg1: any, arg2?: any, arg3?: any): void {
    let callback: ((success: boolean) => void) | undefined;
    if (typeof arg1 === 'string') {
      if (typeof arg2 === 'function') callback = arg2;
      else if (typeof arg3 === 'function') callback = arg3;
    } else if (typeof arg1 === 'function') {
      callback = arg1;
    }
    if (typeof callback === 'function') {
      setTimeout(() => callback!(true), 100);
    }
  }

  startGame(lobbyId?: string): void {
    this._broadcast({
      type: 'START_GAME',
      lobbyId: this.lobbyId,
    });
    this._triggerLobbyStatus('GAME_IN_PROGRESS');
  }

  sendGameEvent(eventData: any): void {
    this._broadcast({
      type: 'GAME_EVENT',
      event: eventData,
      from: this.myPlayerId,
    });
  }

  scoreUpdated(scoreData: any): void {
    const me = this.players.find((p) => p.playerId === this.myPlayerId);
    if (me) {
      me.score = scoreData.value || 0;
    }
    this._broadcast({
      type: 'SCORE_UPDATED',
      playerId: this.myPlayerId,
      scoreData,
    });
  }

  levelComplete(level: number | string, options?: {isFinal?: boolean}): void {
    this._broadcast({type: 'LEVEL_COMPLETE', level, options});
  }

  gameOver(lobbyId?: string): void {
    this._broadcast({type: 'GAME_OVER', lobbyId});
    this._triggerLobbyStatus('GAME_ENDED');
    this._showMockLeaderboard();
  }

  pauseStateChanged(isPaused: boolean): void {
    this._broadcast({type: 'PAUSE_STATE_CHANGED', isPaused});
  }

  private _showMockLeaderboard() {
    if (document.getElementById('mock-leaderboard-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'mock-leaderboard-overlay';

    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      backgroundColor: 'rgba(10, 10, 12, 0.95)',
      backdropFilter: 'blur(12px)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: '100000',
      color: '#ffffff',
      fontFamily:
        'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: '20px',
    });

    const card = document.createElement('div');
    Object.assign(card.style, {
      backgroundColor: '#18181b',
      border: '1px solid #27272a',
      borderRadius: '24px',
      padding: '32px',
      width: '100%',
      maxWidth: '400px',
      boxShadow:
        '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(6, 182, 212, 0.15)',
      textAlign: 'center',
      position: 'relative',
    });

    const title = document.createElement('h2');
    title.innerText = '🏆 Global Leaderboard';
    Object.assign(title.style, {
      margin: '0 0 8px 0',
      fontSize: '24px',
      fontWeight: '900',
      background: 'linear-gradient(to right, #facc15, #06b6d4)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      textTransform: 'uppercase',
      letterSpacing: '1.5px',
    });
    card.appendChild(title);

    const closeBtn = document.createElement('button');
    closeBtn.innerText = 'Dismiss Leaderboard';
    Object.assign(closeBtn.style, {
      width: '100%',
      padding: '12px 0',
      backgroundColor: '#27272a',
      border: 'none',
      borderRadius: '12px',
      color: '#ffffff',
      fontWeight: '700',
      fontSize: '13px',
      cursor: 'pointer',
    });
    closeBtn.onclick = () => {
      overlay.remove();
    };
    card.appendChild(closeBtn);

    overlay.appendChild(card);
    document.body.appendChild(overlay);
  }

  showLeaderboard(lobbyId?: string): void {}

  private _isSplitScreenEnabled(): boolean {
    if ((window as any).__PLAYGROUND_MULTIPLAYER__ === true) {
      return true;
    }
    return getRequestedPlayersCount() > 1;
  }

  private _setupSplitScreen() {
    const html = document.documentElement.outerHTML;
    const playersCount = getRequestedPlayersCount();
    const maxPlayers = 4;

    document.body.innerHTML = '';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.overflow = 'hidden';
    document.body.style.backgroundColor = '#111';

    const container = document.createElement('div');
    container.style.display = 'grid';
    container.style.height = '100vh';
    container.style.width = '100vw';
    container.style.gap = '2px';
    container.style.backgroundColor = '#222';

    const updateGridLayout = (count: number) => {
      if (count <= 1) {
        container.style.gridTemplateColumns = '1fr';
        container.style.gridTemplateRows = '1fr';
      } else if (count === 2) {
        container.style.gridTemplateColumns = '1fr';
        container.style.gridTemplateRows = '1fr 1fr';
      } else {
        container.style.gridTemplateColumns = '1fr 1fr';
        container.style.gridTemplateRows = `repeat(${Math.ceil(count / 2)}, 1fr)`;
      }
    };
    updateGridLayout(playersCount);

    const injectGlobals = (
      htmlStr: string,
      playerId: string,
      totalPlayers: number,
    ) => {
      return htmlStr.replace(
        '<head>',
        `<head><script>
          window.__PLAYER_ID__="${playerId}";
          window.__PLAYERS_COUNT__=${totalPlayers};
        </script>`,
      );
    };

    const hostIframe = document.createElement('iframe');
    hostIframe.style.width = '100%';
    hostIframe.style.height = '100%';
    hostIframe.style.border = 'none';
    container.appendChild(hostIframe);
    document.body.appendChild(container);
    hostIframe.srcdoc = injectGlobals(html, 'player-1', playersCount);
  }

  private _createPlayer(
    id: string,
    name: string,
    isCurrent: boolean,
    isHost: boolean,
    score: number = 0,
  ) {
    return {
      playerId: id,
      displayName: name,
      avatarUrl: '',
      isCurrentPlayer: isCurrent,
      isHost: isHost,
      score: score,
    };
  }

  private _getLobbyInfo(state: string) {
    const mappedPlayers = this.players.map((p) => ({
      ...p,
      isCurrentPlayer: p.playerId === this.myPlayerId,
    }));

    return {
      lobbyId: this.lobbyId,
      gameId: this.gameId,
      minPlayers: this.playersCount,
      maxPlayers: this.playersCount,
      state: state,
      status: state,
      players: mappedPlayers,
    };
  }

  private _broadcast(data: any) {
    if (this.channel) {
      this.channel.postMessage(data);
    }
  }

  private _handleChannelMessage(data: any) {
    if (!data || !data.type) return;
    if (data.type === 'GAME_EVENT' && data.from !== this.myPlayerId) {
      this.onGameEvent?.(data.event);
    }
  }

  private _triggerPresence(action: 'JOIN' | 'LEAVE', player: any) {
    if (this.onPlayerPresence) {
      const mappedPlayer = {
        ...player,
        isCurrentPlayer: player.playerId === this.myPlayerId,
      };
      this.onPlayerPresence({
        action,
        status: 'SUCCESS',
        player: mappedPlayer,
      });
    }
  }

  private _triggerLobbyStatus(status: string) {
    if (this.onLobbyStatus) {
      this.onLobbyStatus({
        status,
        lobbyId: this.lobbyId,
      });
    }
  }
}
