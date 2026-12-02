const SAVE_KEY = 'ciwei-glow-rewards-v1';
const SCARF_PRICE = 3;

export class GlowRewards extends EventTarget {
  constructor({ rewardTiles = [6, 11, 15], storage } = {}) {
    super();
    this.rewardTiles = new Set(rewardTiles);
    this.collected = new Set();
    this.balance = 0;
    this.scarfOwned = false;
    this.active = false;
    this.lastEarned = 0;
    try {
      this.storage = storage ?? globalThis.localStorage;
      const save = JSON.parse(this.storage?.getItem(SAVE_KEY) ?? 'null');
      if (Number.isSafeInteger(save?.balance) && save.balance >= 0) this.balance = save.balance;
      this.scarfOwned = save?.scarfOwned === true;
    } catch {
      // Browser storage can be unavailable. Rewards still work in this session.
    }
  }

  get runGlow() {
    return this.collected.size;
  }

  get canExchange() {
    return !this.scarfOwned && this.balance >= SCARF_PRICE;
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
    if (!this.active || (result !== 'fail' && result !== 'success')) return 0;
    this.active = false;
    this.lastEarned = this.runGlow;
    this.balance = Math.min(Number.MAX_SAFE_INTEGER, this.balance + this.lastEarned);
    this.persist();
    this.notify();
    return this.lastEarned;
  }

  exchangeScarf() {
    if (!this.canExchange) return false;
    this.balance -= SCARF_PRICE;
    this.scarfOwned = true;
    this.persist();
    this.notify();
    return true;
  }

  persist() {
    try {
      this.storage?.setItem(SAVE_KEY, JSON.stringify({
        balance: this.balance,
        scarfOwned: this.scarfOwned,
      }));
    } catch {
      // Keep the in-memory balance if the browser rejects the write.
    }
  }

  notify() {
    this.dispatchEvent(new Event('change'));
  }
}

export class GlowHUD {
  constructor({ rewards, offsets = { top: 60, right: 24, bottom: 62 } }) {
    this.rewards = rewards;
    this.offsets = offsets;
    this.root = document.createElement('aside');
    this.root.id = 'glowHUD';
    this.root.setAttribute('aria-label', '微光背包');
    this.root.innerHTML = `
      <p class="glowTally" role="status"></p>
      <button class="glowExchange" type="button">用 3 枚换月光围巾</button>
    `;
    this.tally = this.root.querySelector('.glowTally');
    this.exchangeButton = this.root.querySelector('.glowExchange');
    this.exchangeButton.addEventListener('click', () => this.rewards.exchangeScarf());
    this.rewards.addEventListener('change', () => this.render());
  }

  mount(parent) {
    for (const edge of ['top', 'right', 'bottom']) {
      this.root.style.setProperty(`--glow-${edge}`, `${this.offsets[edge]}px`);
    }
    parent.appendChild(this.root);
    this.render();
    return this;
  }

  render() {
    const { active, runGlow, rewardTiles, balance, scarfOwned, canExchange } = this.rewards;
    this.tally.textContent = active
      ? `本局微光 ${runGlow}/${rewardTiles.size} · 背包 ${balance} 枚`
      : `微光背包 ${balance} 枚`;
    this.exchangeButton.textContent = scarfOwned ? '月光围巾已佩戴' : '用 3 枚换月光围巾';
    this.exchangeButton.disabled = !canExchange;
  }
}
