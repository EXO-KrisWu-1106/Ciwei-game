import { t } from './story-text.js';

const SAVE_KEY = 'ciwei-glow-rewards-v1';
const SCARF_PRICE = 3;

export class GlowRewards extends EventTarget {
  constructor({ rewardTiles = [6, 11, 15], storage, transact = action => action() } = {}) {
    super();
    this.rewardTiles = new Set(rewardTiles);
    this.collected = new Set();
    this.balance = 0;
    this.scarfCount = 0;
    this.noticeRead = false;
    this.transact = transact;
    this.active = false;
    this.lastEarned = 0;
    try {
      this.storage = storage ?? globalThis.localStorage;
      this.readSave();
      globalThis.addEventListener?.('storage', event => {
        if (event.storageArea !== this.storage || event.key !== SAVE_KEY) return;
        this.readSave();
        this.notify();
      });
    } catch {
      // Browser storage can be unavailable. Rewards still work in this session.
    }
  }

  readSave() {
    if (!this.storage) return;
    try {
      const save = JSON.parse(this.storage.getItem(SAVE_KEY));
      if (!save) return;
      if (Number.isSafeInteger(save.balance) && save.balance >= 0) this.balance = save.balance;
      const count = Number.isSafeInteger(save.scarfCount) && save.scarfCount >= 0
        ? save.scarfCount : Number(save.scarfOwned === true);
      this.scarfCount = Math.max(this.scarfCount, count);
      this.noticeRead ||= save.noticeRead === true;
    } catch {
      // An unreadable save does not prevent a new session.
    }
  }

  get scarfOwned() {
    return this.scarfCount > 0;
  }

  get missingStars() {
    return Math.max(0, SCARF_PRICE - this.balance);
  }

  get runGlow() {
    return this.collected.size;
  }

  get canExchange() {
    return this.balance >= SCARF_PRICE;
  }

  startRun() {
    this.active = true;
    this.collected.clear();
    this.lastEarned = 0;
    this.notify();
  }

  landOn(tile) {
    if (!this.active || !this.rewardTiles.has(tile) || this.collected.has(tile)) return false;
    this.collected.add(tile);
    this.notify();
    return true;
  }

  endRun(result) {
    if (!this.active || !['fail', 'success', 'exit'].includes(result)) return 0;
    this.active = false;
    this.lastEarned = this.runGlow;
    const earned = this.lastEarned;
    this.changeWallet(() => {
      this.balance = Math.min(Number.MAX_SAFE_INTEGER, this.balance + earned);
      return earned > 0;
    });
    return earned;
  }

  exchangeScarf() {
    return this.changeWallet(() => {
      if (!this.canExchange) return false;
      this.balance -= SCARF_PRICE;
      this.scarfCount += 1;
      return true;
    }, 'exchange');
  }

  readNotice() {
    if (!this.noticeRead) this.changeWallet(() => {
      this.noticeRead = true;
      return true;
    });
  }

  changeWallet(change, reason) {
    this.pendingChange = this.transact(() => {
      this.readSave();
      const changed = change();
      if (changed) this.persist();
      this.notify();
      if (changed && reason === 'exchange') this.dispatchEvent(new Event('exchange'));
      return changed;
    });
    return this.pendingChange;
  }

  persist() {
    try {
      this.storage?.setItem(SAVE_KEY, JSON.stringify({
        balance: this.balance,
        scarfCount: this.scarfCount,
        scarfOwned: this.scarfOwned,
        noticeRead: this.noticeRead,
      }));
    } catch {
      this.storage = undefined; // Continue with this in-memory wallet when storage is full or blocked.
    }
  }

  notify() {
    this.dispatchEvent(new Event('change'));
  }
}

// Keep the in-game shop and the settlement dialog in sync with the same wallet.
export function updateExchangeControl(button, hint, rewards) {
  button.disabled = !rewards.canExchange;
  hint.hidden = rewards.canExchange;
  hint.textContent = rewards.canExchange ? '' : t('还差 {n} 枚星星', { n: rewards.missingStars });
}

export class GlowHUD {
  constructor({ rewards }) {
    this.rewards = rewards;
    this.root = document.createElement('aside');
    this.root.id = 'glowHUD';
    this.root.setAttribute('aria-label', t('星星背包'));
    this.root.innerHTML = `
      <div class="rewardCounts" role="status" aria-live="polite" aria-atomic="true">
        <span class="rewardPair" data-counter="stars">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48">
            <path fill="#ffd26e" stroke="#ffdf91" stroke-linejoin="round" stroke-width="2.4" d="m24 3 6.4 13.3 14.5 2.1-10.5 10.3 2.5 14.5L24 36.4l-12.9 6.8 2.5-14.5L3.1 18.4l14.5-2.1Z"/>
          </svg>
          <span class="rewardSrLabel"></span><span class="rewardAmount">× <span class="rewardNumber">0</span></span>
        </span>
        <span class="rewardPair" data-counter="scarves">
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 11c1-4 5.6-6.2 12-5.6 5.9.5 10 3 10.3 6 .4 3.8-4 6.4-10.9 6.2C14.2 17.4 8.1 15.3 9 11Z"/>
            <path d="M11 9.5c3.3 3.9 13.3 5.3 19.2 1.5M15 17c-.5 5.3-2.2 10-5.3 14l6.5 3c4.1-5.1 6.2-10.8 6.9-16.2M24.2 17.7c.3 4.3 2 7.7 5.7 10.7l-4.7 4.2c-3-2.7-4.9-5.5-5.6-7.5M10 32l-1.2 2m3.9-.9-1.1 2.1m3.8-.8-1 2m12-4.2 1.5 1.8m1-4.1 1.6 1.8"/>
          </svg>
          <span class="rewardSrLabel"></span><span class="rewardAmount">× <span class="rewardNumber">0</span></span>
        </span>
      </div>
      <div class="rewardTools">
        <button class="rewardBell" type="button" aria-expanded="false" aria-controls="rewardPanel">
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 4a2 2 0 0 1 4 0m-9 13c2-2 2-4 2-7a5 5 0 0 1 10 0c0 3 0 5 2 7l.4.6H4.6ZM10 20a2.2 2.2 0 0 0 4 0"/>
          </svg>
          <span class="noticeDot" aria-hidden="true"></span>
        </button>
        <div id="rewardPanel" class="rewardShop" hidden>
          <p id="rewardNotice"></p>
          <button class="glowExchange" type="button" aria-describedby="shopShortfall"></button>
          <p id="shopShortfall" class="starShortfall"></p>
        </div>
      </div>`;
    const find = selector => this.root.querySelector(selector);
    this.stars = find('[data-counter="stars"] .rewardNumber');
    this.scarves = find('[data-counter="scarves"] .rewardNumber');
    find('[data-counter="stars"] .rewardSrLabel').textContent = t('星星');
    find('[data-counter="scarves"] .rewardSrLabel').textContent = t('月光围巾');
    this.exchangeButton = find('.glowExchange');
    this.exchangeButton.textContent = t('用 3 枚星星换 1 条月光围巾');
    this.hint = find('#shopShortfall');
    this.bell = find('.rewardBell');
    this.dot = find('.noticeDot');
    this.panel = find('#rewardPanel');
    const notice = find('#rewardNotice');
    notice.textContent = t('本局收集的星星会在结算时放进背包。');
    this.bell.addEventListener('click', () => {
      if (this.closePanel()) return;
      this.panel.hidden = false;
      this.bell.setAttribute('aria-expanded', 'true');
      rewards.readNotice();
    });
    this.root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && this.closePanel()) {
        event.stopPropagation();
        this.bell.focus();
      }
    });
    this.root.addEventListener('focusout', event => {
      if (!this.root.contains(event.relatedTarget)) this.closePanel();
    });
    this.exchangeButton.addEventListener('click', () => rewards.exchangeScarf());
    rewards.addEventListener('change', () => this.render());
    rewards.addEventListener('exchange', () => {
      for (const number of [this.stars, this.scarves]) {
        for (const previous of number.getAnimations()) previous.cancel();
        number.animate([{ color: '#ffd26e' }, { color: '#ffd26e', offset: 0.35 },
          { color: '#fff2dc' }], { duration: 650, easing: 'ease-out' });
      }
    });
  }

  closePanel() {
    if (this.panel.hidden) return false;
    this.panel.hidden = true;
    this.bell.setAttribute('aria-expanded', 'false');
    return true;
  }

  mount(parent) {
    parent.appendChild(this.root);
    this.render();
    return this;
  }

  render() {
    const { balance, scarfCount, noticeRead } = this.rewards;
    this.stars.textContent = String(balance);
    this.scarves.textContent = String(scarfCount);
    this.dot.hidden = noticeRead;
    const label = noticeRead ? t('通知与兑换') : t('通知与兑换，有未读消息');
    this.bell.setAttribute('aria-label', label);
    this.bell.title = label;
    updateExchangeControl(this.exchangeButton, this.hint, this.rewards);
  }
}
