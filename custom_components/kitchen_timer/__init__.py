"""The Kitchen Timer integration."""
from __future__ import annotations

import logging

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import ATTR_DEVICE_ID, ATTR_ENTITY_ID, CONF_UNIT_OF_MEASUREMENT
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.helpers import device_registry as dr, entity_registry as er

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Kitchen Timer from a config entry."""
    device_registry = dr.async_get(hass)
    entity_registry = er.async_get(hass)

    device = device_registry.async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(DOMAIN, entry.entry_id)},
        name=entry.title,
    )

    timer_entity_id = entry.data["timer_entity"]
    if entity_registry.async_get(timer_entity_id):
        entity_registry.async_update_entity(timer_entity_id, device_id=device.id)

    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = entry.data

    # Forward the setup to the number platform
    await hass.config_entries.async_forward_entry_setups(entry, ["number"])

    async def start_timer(service: ServiceCall):
        """Handle the service call to start the timer."""
        device_id = service.data[ATTR_DEVICE_ID]
        device_entries = er.async_entries_for_device(entity_registry, device_id)
        
        # Find the config entry that belongs to our domain
        config_entry_id = next((e.config_entry_id for e in device_entries if e.config_entry_id), None)

        if not config_entry_id:
            _LOGGER.error(f"Could not find a config entry for device {device_id}")
            return

        config_entry = hass.config_entries.async_get_entry(config_entry_id)
        if not config_entry or config_entry.domain != DOMAIN:
            _LOGGER.error(f"Could not find kitchen_timer config entry with id {config_entry_id}")
            return

        timer_entity_id = config_entry.data["timer_entity"]

        number_entity = next(
            (
                entity
                for entity in device_entries
                if entity.entity_id.startswith("number.")
            ),
            None,
        )

        if not number_entity:
            _LOGGER.error(f"Could not find a number entity for device {device_id}")
            return

        number_state = hass.states.get(number_entity.entity_id)
        if not number_state:
            _LOGGER.error(f"Could not get state for {number_entity.entity_id}")
            return

        duration = float(number_state.state)
        if (
            number_state.attributes.get(CONF_UNIT_OF_MEASUREMENT) == "minutes"
        ):
            duration *= 60

        await hass.services.async_call(
            "timer",
            "start",
            {ATTR_ENTITY_ID: timer_entity_id, "duration": duration},
            blocking=True,
        )

    hass.services.async_register(DOMAIN, "start", start_timer)

    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    hass.services.async_remove(DOMAIN, "start")
    if entry.entry_id in hass.data[DOMAIN]:
        hass.data[DOMAIN].pop(entry.entry_id)
    
    # Unload the platform
    return await hass.config_entries.async_unload_platforms(entry, ["number"])