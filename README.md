# Kitchen Timer for Home Assistant

A complete kitchen timer solution for Home Assistant consisting of a custom integration and Lovelace card. It provides a clean interface with an icon, name, slider for setting time, and digital countdown display.

## Features

- **Custom Integration**: Creates a device with a number entity for configurable timer duration
- **Custom Lovelace Card**: Native-looking card that integrates seamlessly with your dashboard
- **Timer Controls**: Use any existing Home Assistant timer entity
- **Smooth Interface**: Responsive slider with real-time countdown display
- **Flexible Duration**: Choose between minutes or seconds as your time unit
- **Visual Feedback**: Uses timer entity's icon and standard HA styling

## Components

This repository contains two main components:

1. **Kitchen Timer Integration** (`custom_components/kitchen_timer/`) - Creates devices and manages timer functionality
2. **Kitchen Timer Card** (`src/` → `dist/`) - Frontend card for controlling timers

## Installation

### Prerequisites

- Home Assistant with custom integrations support
- Node.js and npm (for building the card)
- At least one timer entity in Home Assistant (e.g., `timer.kitchen`)

### Step 1: Install the Integration

1. **Copy the integration files:**
   ```bash
   cp -r custom_components/kitchen_timer /path/to/your/homeassistant/custom_components/
   ```
   
   Or manually create the directory structure:
   ```
   /config/custom_components/kitchen_timer/
   ├── __init__.py
   ├── config_flow.py
   ├── const.py
   ├── icon.png
   ├── manifest.json
   ├── number.py
   ├── services.yaml
   └── strings.json
   ```

2. **Restart Home Assistant** to load the new integration

3. **Add the integration:**
   - Go to Settings → Devices & Services
   - Click "Add Integration"
   - Search for "Kitchen Timer"
   - Select a timer entity (like `timer.kitchen`)
   - Choose time unit (minutes or seconds)
   - The integration will create a device with a number entity for duration control

### Step 2: Build and Install the Card

1. **Build the card:**
   ```bash
   npm install
   npm run build
   ```

2. **Copy the card files to Home Assistant:**
   ```bash
   cp dist/kitchen-timer-card.js /path/to/your/homeassistant/www/community/kitchen-timer-card/
   ```
   
   Create the directory if it doesn't exist:
   ```bash
   mkdir -p /config/www/community/kitchen-timer-card/
   ```

3. **Add the card resource to Home Assistant:**
   - Go to Settings → Dashboards → Resources tab
   - Click "Add Resource"
   - URL: `/local/community/kitchen-timer-card/kitchen-timer-card.js`
   - Resource type: JavaScript module

### Step 3: Add the Card to Your Dashboard

1. **Edit a dashboard**
2. **Add a new card**
3. **Search for "Kitchen Timer Card"**
4. **Configure the card:**
   - **Device**: Select your Kitchen Timer device
   - **Name Override** (optional): Custom display name

## Usage

### Setting Up a Timer

1. **Create a timer entity** in Home Assistant (if you don't have one):
   ```yaml
   # configuration.yaml
   timer:
     kitchen:
       name: Kitchen Timer
       duration: "00:30:00"  # 30 minutes default
       icon: mdi:chef-hat
   ```

2. **Add the Kitchen Timer integration** and select your timer entity

3. **Add the Kitchen Timer Card** to your dashboard and select the device

### Using the Card

- **Drag slider right**: Start timer with selected duration
- **Drag slider left to 0**: Cancel/stop running timer
- **During countdown**: Slider shows remaining time and counts down
- **Timer display**: Shows MM:SS format, 00:00 when idle
- **Icon**: Uses your timer entity's icon with standard HA styling

## Configuration Options

### Integration Setup

When adding the Kitchen Timer integration:
- **Timer Entity**: Choose any existing timer entity
- **Unit of Measurement**: 
  - "minutes" - Slider range 1-1440 (24 hours)
  - "seconds" - Slider range 1-86400 (24 hours)

### Card Configuration

```yaml
type: custom:kitchen-timer-card
device: [device_id]              # Required: Kitchen Timer device
name: "My Kitchen Timer"         # Optional: Override display name
```

## Development

### Building the Card

```bash
# Install dependencies
npm install

# Build for production
npm run build

# Watch for changes during development
npm run watch
```

### File Structure

```
├── custom_components/kitchen_timer/    # Integration files
├── src/                               # Card source files
│   ├── kitchen-timer-card.ts         # Main card component
│   └── kitchen-timer-card-editor.ts  # Card editor
├── dist/                              # Built card files
└── README.md
```

## Troubleshooting

### Common Issues

1. **"Entities not found for device"**
   - Restart Home Assistant after installing the integration
   - Check that the number entity was created (should be `number.[device_name]_duration`)

2. **Card not appearing in card picker**
   - Ensure the resource is added in Settings → Dashboards → Resources
   - Clear browser cache
   - Check browser console for JavaScript errors

3. **Timer not starting**
   - Check Home Assistant logs for Kitchen Timer integration errors
   - Verify the timer entity exists and is accessible
   - Ensure the integration's service is registered

### Logs

Check Home Assistant logs for integration issues:
```
Settings → System → Logs
Filter by: kitchen_timer
```

## License

This project is provided as-is for personal use with Home Assistant.
