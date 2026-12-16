import { menuStyles } from './menu-styles.js';
import { LitElement, html, css } from 'lit';
import { map } from 'lit/directives/map.js';
import { levelSections } from '../../entities/level-definitions.js';
import { eventBus } from '../../utils/event-bus.js';
import { formatTime } from '../ui-utils.js';
import './bitmap-text.js';

export class StatsModal extends LitElement {
  static styles = [menuStyles, css`
    .modal-content {
      max-width: 700px;
    }

    .title-container {
      display: flex;
      justify-content: center;
      margin-bottom: 25px;
    }

    .stats-list-container {
      display: flex; flex-direction: column; gap: 20px; padding: 10px;
    }
    .level-section-stats {
      background-color: #211e3b; padding: 15px; border: 1px solid #544975;
    }
    .section-title-container {
      margin: 0 0 15px 0;
      border-bottom: 2px solid #443c68;
      padding-bottom: 10px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 15px;
    }
    .stat-row {
      display: grid;
      grid-template-columns: 100px repeat(3, 1fr);
      align-items: center;
      background-color: #211e3b;
      padding: 10px 15px;

      gap: 10px;
      text-align: left;
    }
    .stat-header {
        font-weight: bold;
        color: #ccc;
    }
    .stat-header .stat-cell {
        justify-content: center;
        border-bottom: 1px solid #584e7d;
        padding-bottom: 8px;
    }
    .stat-cell {
        display: flex;
        justify-content: center;
        align-items: center;
    }
    .stat-cell.level-name {
        font-weight: bold;
        justify-content: flex-start;
    }

  `];

  static properties = {
    gameState: { type: Object },
    fontRenderer: { type: Object },
  };

  _dispatchClose() {
    eventBus.publish('playSound', { key: 'button_click', volume: 0.8, channel: 'UI' });
    this.dispatchEvent(new CustomEvent('close-modal', { bubbles: true, composed: true }));
  }
  
  _getStatDisplay(value, formatter = null) {
      if (value === null || value === undefined) {
          return '-';
      }
      return formatter ? formatter(value) : value.toString();
  }

  render() {
    if (!this.gameState || !this.gameState.levelStats) {
      return html``;
    }

    const { levelStats } = this.gameState;

    return html`
      <div class="modal-overlay" @click=${this._dispatchClose}>
        <div class="modal-content" @click=${e => e.stopPropagation()}>
          <button class="close-button" aria-label="Close" @click=${this._dispatchClose}></button>
          <div class="title-container">
            <bitmap-text .fontRenderer=${this.fontRenderer} text="Level Statistics" scale="3" outlineColor="black" outlineWidth="2"></bitmap-text>
          </div>
          <div class="stats-list-container">
            ${map(levelSections, (section, sectionIndex) => html`
              <div class="level-section-stats">
                <div class="section-title-container">
                  <bitmap-text .fontRenderer=${this.fontRenderer} text=${section.name} scale="2"></bitmap-text>
                </div>
                <div class="stats-grid">
                    <div class="stat-row stat-header">
                        <div class="stat-cell level-name">Level</div>
                        <div class="stat-cell">Fastest Time</div>
                        <div class="stat-cell">Lowest Deaths</div>
                        <div class="stat-cell">Attempts</div>
                    </div>

                  ${map(section.levels, (_, levelIndex) => {
                    const levelId = `${sectionIndex}-${levelIndex}`;
                    const stats = levelStats[levelId] || { fastestTime: null, lowestDeaths: null, totalAttempts: 0 };
                    
                    return html`
                        <div class="stat-row">
                            <div class="stat-cell level-name">Level ${levelIndex + 1}</div>
                            <div class="stat-cell">${this._getStatDisplay(stats.fastestTime, formatTime)}</div>
                            <div class="stat-cell">${this._getStatDisplay(stats.lowestDeaths)}</div>
                            <div class="stat-cell">${this._getStatDisplay(stats.totalAttempts)}</div>
                        </div>
                    `;
                  })}
                </div>
              </div>
            `)}
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define('stats-modal', StatsModal);