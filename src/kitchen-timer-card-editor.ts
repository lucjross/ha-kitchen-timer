import { LitElement, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { HomeAssistant, LovelaceCardEditor, fireEvent } from 'custom-card-helpers';

// Removed: import '@home-assistant-frontend/src/components/ha-selector/ha-selector';

@customElement('kitchen-timer-card-editor')
export class KitchenTimerCardEditor extends LitElement implements LovelaceCardEditor {
    @property({ attribute: false }) public hass!: HomeAssistant;
    @state() private _config?:
        {
            device: string;
            name: string;
        };
    @state() private _helpersLoaded = false;

    public setConfig(config: any): void {
        this._config = config;
        this._loadCardHelpers();
    }

    protected render() {
        if (!this.hass) {
            return html``;
        }

        if (!this._helpersLoaded) {
            return html`Loading editor...`; // Show a loading message
        }

        // _config might still be undefined on first render, so handle it.
        const currentDevice = this._config?.device || '';
        const currentName = this._config?.name || '';

        return html`
            <div class="card-config">
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{ 
                        device: { 
                            integration: 'kitchen_timer' 
                        } 
                    }}
                    .value=${currentDevice}
                    .label="Kitchen Timer Device"
                    @value-changed=${this._valueChanged}
                ></ha-selector>
                <ha-textfield
                    label="Optional Name Override"
                    .value=${currentName}
                    .configValue=${'name'}
                    @input=${this._valueChanged}
                ></ha-textfield>
            </div>
        `;
    }

    private async _loadCardHelpers(): Promise<void> {
        if (this._helpersLoaded) return;
        await (window as any).loadCardHelpers();
        this._helpersLoaded = true;
        this.requestUpdate(); // Request re-render after helpers are loaded
    }

    private _valueChanged(ev: any): void {
        console.debug('Kitchen Timer Card Editor: _valueChanged called with:', ev);
        console.debug('Kitchen Timer Card Editor: Current config:', this._config);
        console.debug('Kitchen Timer Card Editor: Has hass:', !!this.hass);
        
        if (!this._config || !this.hass) {
            console.warn('Kitchen Timer Card Editor: Missing config or hass in _valueChanged');
            return;
        }
        const target = ev.target;
        if (!target) {
            console.warn('Kitchen Timer Card Editor: No target in event');
            return;
        }

        console.debug('Kitchen Timer Card Editor: Target:', target);
        console.debug('Kitchen Timer Card Editor: Target configValue:', target.configValue);
        console.debug('Kitchen Timer Card Editor: Target value:', target.value);
        console.debug('Kitchen Timer Card Editor: Event detail:', ev.detail);

        // Handle different event types
        let configKey: string;
        let configValue: any;
        
        if (ev.detail && ev.detail.value !== undefined) {
            // This is likely from ha-selector
            configKey = 'device';
            configValue = ev.detail.value;
        } else if (target.configValue) {
            configKey = target.configValue;
            configValue = target.value;
        } else {
            configKey = 'device';
            configValue = target.value;
        }

        console.debug('Kitchen Timer Card Editor: Using configKey:', configKey, 'configValue:', configValue);

        const newConfig = {
            ...this._config,
            [configKey]: configValue,
        };

        console.debug('Kitchen Timer Card Editor: New config:', newConfig);
        fireEvent(this, 'config-changed', { config: newConfig });
    }
}
