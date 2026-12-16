import { menuStyles } from './menu-styles.js';
import { LitElement, html, css } from 'lit';
import { map } from 'lit/directives/map.js';
import { characterConfig } from '../../entities/level-definitions.js';
import { eventBus } from '../../utils/event-bus.js';
import './character-card.js';
import './bitmap-text.js';

export class CharacterMenu extends LitElement {
  static styles = [menuStyles, css`
    .modal-content {
      max-width: 800px;
    }
    .title-container, .subtitle-container {
        display: flex;
        justify-content: center;
        margin-bottom: 10px;
    }
    .subtitle-container {
        margin-bottom: 25px;
    }
    .shop-button {
      background-color: #f39c12; color: #fff; border: 2px solid #e67e22;
      padding: 10px 20px; cursor: pointer;
      display: flex; justify-content: center; align-items: center;

      margin: 0 auto 20px auto;
    }
    .shop-button:hover {
      background-color: #e67e22; transform: translateY(-2px);
    }

    #character-selection-container {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr));
      gap: 20px;
      padding: 10px;
      grid-auto-rows: 1fr;
    }

  `];

  static properties = {
      gameState: { type: Object },
      keybinds: { type: Object },
      assets: { type: Object },
      fontRenderer: { type: Object },
  };

  _dispatchClose() {
    eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
    this.dispatchEvent(new CustomEvent('close-modal', { bubbles: true, composed: true }));
  }
  
  _openShop() {
      eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
      this.dispatchEvent(new CustomEvent('open-modal', { detail: { modal: 'shop' }, bubbles: true, composed: true }));
  }

  render() {
    if (!this.gameState || !this.assets) {
        return html`<div class="modal-overlay">Loading...</div>`;
    }

    const characterIds = Object.keys(characterConfig);

    return html`
        <div class="modal-overlay" @click=${this._dispatchClose}>
            <div class="modal-content" @click=${e => e.stopPropagation()}>
                <button class="close-button" aria-label="Close" @click=${this._dispatchClose}></button>
                <div class="title-container">
                    <bitmap-text .fontRenderer=${this.fontRenderer} text="Character Selection" scale="3" outlineColor="black" outlineWidth="2"></bitmap-text>
                </div>
                <div class="subtitle-container">
                    <bitmap-text .fontRenderer=${this.fontRenderer} text="Choose Your Hero!" scale="2"></bitmap-text>
                </div>
                
                <div style="display:flex; justify-content:center;">
                    <button class="shop-button" @click=${this._openShop}>
                        <bitmap-text .fontRenderer=${this.fontRenderer} text="Cosmetics Shop" scale="1.5"></bitmap-text>
                    </button>
                </div>

                <div id="character-selection-container">
                    ${map(characterIds, (id) => html`
                        <character-card
                            .characterId=${id}
                            .keybinds=${this.keybinds}
                            .progress=${this.gameState.characterProgress(id)}
                            .idleSprite=${this.assets.characters[id]?.playerIdle}
                            .isLocked=${!this.gameState.isCharacterUnlocked(id)}
                            .isSelected=${this.gameState.selectedCharacter === id}
                            .fontRenderer=${this.fontRenderer}
                        ></character-card>
                    `)}
                </div>
            </div>
        </div>
    `;
  }
}

customElements.define('character-menu', CharacterMenu);