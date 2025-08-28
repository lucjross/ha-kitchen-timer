"""The Kitchen Timer number platform."""
from __future__ import annotations

import logging
from typing import Any

from homeassistant.components.number import NumberEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_UNIT_OF_MEASUREMENT
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity import DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up the number entity from a config entry."""
    _LOGGER.debug("Setting up number entity for entry: %s", entry.entry_id)

    device_info = DeviceInfo(
        identifiers={(DOMAIN, entry.entry_id)},
        name=entry.title,
    )

    unit = entry.data[CONF_UNIT_OF_MEASUREMENT]
    is_minutes = unit == "minutes"

    unique_id = f"{entry.entry_id}_duration"
    _LOGGER.debug("Creating number entity with unique_id: %s", unique_id)

    number_entity = KitchenTimerNumber(
        unique_id=unique_id,
        name=f"{entry.title} Duration",
        unit=unit,
        min_value=1,
        max_value=1440 if is_minutes else 86400,  # Max of 1 day
        step=1,
        initial_value=30 if is_minutes else 600,
        device_info=device_info,
    )

    _LOGGER.debug("Adding number entity: %s", number_entity.entity_id)
    async_add_entities([number_entity])


class KitchenTimerNumber(NumberEntity):
    """Representation of a kitchen timer number entity."""

    def __init__(
        self,
        unique_id: str,
        name: str,
        unit: str,
        min_value: float,
        max_value: float,
        step: float,
        initial_value: float,
        device_info: DeviceInfo,
    ) -> None:
        """Initialize the number entity."""
        self._attr_unique_id = unique_id
        self._attr_name = name
        self._attr_native_unit_of_measurement = unit
        self._attr_native_min_value = min_value
        self._attr_native_max_value = max_value
        self._attr_native_step = step
        self._attr_native_value = initial_value
        self._attr_device_info = device_info
        self._attr_should_poll = False
        
        _LOGGER.debug("KitchenTimerNumber initialized: %s", unique_id)

    async def async_set_native_value(self, value: float) -> None:
        """Set the value of the number entity."""
        self._attr_native_value = value
        self.async_write_ha_state()
        _LOGGER.debug("Number entity %s value set to: %s", self.entity_id, value)