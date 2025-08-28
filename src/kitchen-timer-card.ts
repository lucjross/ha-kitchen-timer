import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { HomeAssistant, LovelaceCardEditor } from 'custom-card-helpers';
import { PropertyValues } from 'lit';

import './kitchen-timer-card-editor'; // Static import of the editor
import { KitchenTimerCardEditor } from './kitchen-timer-card-editor'; // Import the editor class for typing

interface CardConfig {
    device: string; // The device_id for the Kitchen Timer
    name?: string;
}

// This puts your card into the UI card picker dialog
(window as any).customCards = (window as any).customCards || [];
(window as any).customCards.push({
  type: 'kitchen-timer-card',
  name: 'Kitchen Timer Card',
  description: 'A custom card for managing kitchen timers.',
});

@customElement('kitchen-timer-card')
export class KitchenTimerCard extends LitElement {
    @property({ attribute: false }) public hass!: HomeAssistant;
    @state() private _config?: CardConfig;

    @state() private _timerEntityId?: string;
    @state() private _numberEntityId?: string;
    @state() private _sliderValue: number = 0;
    private _updateInterval?: number;
    private _userDragging: boolean = false;

    public static async getConfigElement(): Promise<LovelaceCardEditor> {
        try {
            // The editor is now statically imported, so no need for dynamic import here
            return document.createElement('kitchen-timer-card-editor') as KitchenTimerCardEditor;
        } catch (e) {
            console.error("Error loading card editor:", e);
            // Fallback to a basic element if editor fails to load
            const errorElement = document.createElement('div');
            errorElement.innerText = "Error loading card editor. Check console for details.";
            return errorElement as unknown as LovelaceCardEditor; // Cast to satisfy type
        }
    }

    public static getStubConfig(): object {
        try {
            return {};
        } catch (e) {
            console.error("Error getting stub config:", e);
            return {};
        }
    }

    public setConfig(config: CardConfig): void {
        if (!config || !config.device) {
            throw new Error('Kitchen Timer Card: Device is required in configuration');
        }
        this._config = config;
        this._findEntities();
    }

    private async _findEntities(): Promise<void> {
        if (!this.hass || !this._config || !this._config.device) return;

        try {
            // Get all entities for this device
            const allEntities = await this.hass.callWS<any[]>({ type: 'config/entity_registry/list' });
            const deviceEntities = allEntities.filter(e => e.device_id === this._config!.device);

            // Find the number entity associated with the selected device
            this._numberEntityId = deviceEntities.find(e => e.entity_id.startsWith('number.'))?.entity_id;

            // Get the device from hass.devices (like the example code)
            const device = Object.values((this.hass as any).devices || {}).find((d: any) => d.id === this._config!.device);

            if (device && device.config_entries && device.config_entries.length > 0) {
                // Get config entries for kitchen_timer domain
                const configEntries = await this.hass.callWS<{ entry_id: string; data: any; domain: string }[]>({
                    type: 'config_entries/get',
                    domain: 'kitchen_timer',
                });
                
                // Find the config entry that matches this device
                const matchingEntry = configEntries.find(entry => 
                    device.config_entries.includes(entry.entry_id)
                );

                if (matchingEntry && matchingEntry.data && matchingEntry.data.timer_entity) {
                    this._timerEntityId = matchingEntry.data.timer_entity;
                } else {
                    // Fallback: find timer entity from device entities
                    const timerEntity = deviceEntities.find(e => e.entity_id.startsWith('timer.'));
                    if (timerEntity) {
                        this._timerEntityId = timerEntity.entity_id;
                    }
                }
            }
        } catch (error) {
            console.error('Kitchen Timer Card: Error finding entities:', error);
        }
    }

    protected updated(changedProps: PropertyValues): void {
        if (changedProps.has('hass') && this.hass) {
            this._findEntities();
        }

        if (!this._timerEntityId || !this._numberEntityId) return;

        const timerState = this.hass.states[this._timerEntityId];
        const numberState = this.hass.states[this._numberEntityId];
        
        if (timerState && timerState.state === 'active') {
            // Timer is running - show countdown and start interval updates
            const finishesAt = new Date(timerState.attributes.finishes_at).getTime();
            const now = Date.now();
            const remainingSeconds = Math.max(0, Math.round((finishesAt - now) / 1000));
            
            // Only update slider value if user isn't dragging
            if (!this._userDragging) {
                this._sliderValue = remainingSeconds;
            }
            
            // Start interval to update countdown every second
            if (!this._updateInterval) {
                this._updateInterval = window.setInterval(() => {
                    const currentTimerState = this.hass.states[this._timerEntityId!];
                    if (currentTimerState && currentTimerState.state === 'active') {
                        const currentFinishesAt = new Date(currentTimerState.attributes.finishes_at).getTime();
                        const currentNow = Date.now();
                        const currentRemaining = Math.max(0, Math.round((currentFinishesAt - currentNow) / 1000));
                        // Only update if user isn't dragging
                        if (!this._userDragging) {
                            this._sliderValue = currentRemaining;
                            this.requestUpdate();
                        }
                    } else {
                        // Timer is no longer active, clear interval
                        this._clearUpdateInterval();
                    }
                }, 1000);
            }
        } else {
            // Timer is idle - clear any interval
            this._clearUpdateInterval();
            // Don't automatically reset slider value - let user control it
            // Only set to 0 if timer was just cancelled
            if (this._sliderValue > 0 && changedProps.has('hass') && !this._userDragging) {
                const prevTimerState = changedProps.get('hass')?.states?.[this._timerEntityId];
                if (prevTimerState?.state === 'active' && timerState.state === 'idle') {
                    // Timer just finished or was cancelled - reset slider to 0
                    this._sliderValue = 0;
                }
            }
        }
    }

    protected render() {
        if (!this._config || !this.hass) {
            return html``;
        }

        if (!this._timerEntityId || !this._numberEntityId) {
            return html`<ha-card><div class="warning">Entities not found for device. Please check configuration.</div></ha-card>`;
        }

        const timerState = this.hass.states[this._timerEntityId];
        const numberState = this.hass.states[this._numberEntityId];

        if (!timerState || !numberState) {
            return html`<ha-card><div class="warning">One or more entities are not available.</div></ha-card>`;
        }

        const min = 0; // Slider always goes from 0 (off) 
        const max = Number(numberState.state); // to the configured max duration
        const step = 1;
        const unit = numberState.attributes.unit_of_measurement || numberState.attributes.native_unit_of_measurement || 'seconds';

        const displayName = this._config.name || timerState.attributes.friendly_name;
        const displayIcon = timerState.attributes.icon || 'mdi:timer-outline';
        
        // Determine what to show in the time display
        let displayTime: string;
        if (timerState.state === 'active') {
            // Timer is running - show countdown
            displayTime = this._formatTime(this._sliderValue, 'seconds'); // Always show seconds for countdown
        } else if (timerState.state === 'idle' && this._sliderValue === 0) {
            // Timer is idle and slider is at 0 - show 00:00
            displayTime = '00:00';
        } else {
            // Timer is idle but slider has a value - show configured duration
            displayTime = this._formatTime(this._sliderValue, unit);
        }

        return html`
            <ha-card>
                <div class="card-content">
                    <div class="row">
                        <ha-icon icon="${displayIcon}"></ha-icon>
                        <div class="name">${displayName}</div>
                        <ha-slider
                                .min=${min}
                                .max=${max}
                                .step=${step}
                                .value=${this._sliderValue}
                                @change=${this._handleSliderChange}
                                @input=${this._handleSliderInput}
                                @pointerdown=${this._handleSliderStart}
                                @pointerup=${this._handleSliderEnd}
                                pin
                        ></ha-slider>
                        <div class="time-display">${displayTime}</div>
                    </div>
                </div>
            </ha-card>
        `;
    }

    private _formatTime(value: number, unit: string): string {
        const seconds = unit === 'minutes' ? value * 60 : value;
        const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
        const secs = Math.round(seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    }

    private _handleSliderStart(): void {
        // User started dragging
        this._userDragging = true;
    }

    private _handleSliderEnd(): void {
        // User stopped dragging
        this._userDragging = false;
    }

    private _handleSliderInput(ev: Event): void {
        // This fires during dragging - just update the display value without calling services
        const newValue = Number((ev.target as HTMLInputElement).value);
        this._sliderValue = newValue;
    }

    private async _handleSliderChange(ev: Event): Promise<void> {
        // This fires when user stops dragging - actually call the services
        if (!this._numberEntityId || !this._timerEntityId) return;

        const newValue = Number((ev.target as HTMLInputElement).value);
        this._sliderValue = newValue;

        try {
            if (newValue === 0) {
                // Slider moved to 0 - stop the timer if it's running
                const timerState = this.hass.states[this._timerEntityId];
                if (timerState && timerState.state === 'active') {
                    await this.hass.callService('timer', 'cancel', {
                        entity_id: this._timerEntityId,
                    });
                }
            } else {
                // Slider moved to a value > 0 - start the timer with this specific duration
                const numberState = this.hass.states[this._numberEntityId];
                const unit = numberState.attributes.unit_of_measurement || numberState.attributes.native_unit_of_measurement || 'seconds';
                
                // Calculate duration in seconds
                const durationInSeconds = unit === 'minutes' ? newValue * 60 : newValue;
                
                await this.hass.callService('timer', 'start', {
                    entity_id: this._timerEntityId,
                    duration: durationInSeconds,
                });
            }
        } catch (error) {
            console.error('Kitchen Timer Card: Error in slider change handler:', error);
        }
    }

    private _clearUpdateInterval(): void {
        if (this._updateInterval) {
            clearInterval(this._updateInterval);
            this._updateInterval = undefined;
        }
    }

    disconnectedCallback(): void {
        super.disconnectedCallback();
        this._clearUpdateInterval();
    }

    public getCardSize(): number {
        return 1;
    }

    static styles = css`
        .card-content { padding: 16px; }
        .warning { padding: 16px; color: var(--error-color); }
        .row { display: flex; align-items: center; gap: 16px; }
        .name { flex-shrink: 0; white-space: nowrap; }
        ha-slider { flex-grow: 1; }
        .time-display { font-variant-numeric: tabular-nums; flex-shrink: 0; font-size: 1.2em; }
        ha-icon { color: var(--state-icon-color); }
    `;
}
