"""Config flow for Kitchen Timer integration."""
from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.data_entry_flow import FlowResult
from homeassistant.helpers import selector
from homeassistant.helpers.entity_registry import async_get, EntityRegistry

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)


class ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for Kitchen Timer."""

    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: config_entries.ConfigEntry) -> config_entries.OptionsFlow:
        return OptionsFlowHandler(config_entry)

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Handle the initial step."""
        if user_input is None:
            return self.async_show_form(
                step_id="user",
                data_schema=vol.Schema(
                    {
                        vol.Required("timer_entity"): selector.EntitySelector(
                            selector.EntitySelectorConfig(domain="timer")
                        ),
                        vol.Required(
                            "unit_of_measurement", default="minutes"
                        ): selector.SelectSelector(
                            selector.SelectSelectorConfig(
                                options=["minutes", "seconds"],
                                translation_key="units",
                                mode=selector.SelectSelectorMode.DROPDOWN,
                            ),
                        ),
                    }
                ),
            )

        entity_registry: EntityRegistry = async_get(self.hass)
        timer_entity = entity_registry.async_get(user_input["timer_entity"])
        title = timer_entity.name if timer_entity else user_input["timer_entity"]

        return self.async_create_entry(title=f"Kitchen Timer for {title}", data=user_input)


class OptionsFlowHandler(config_entries.OptionsFlow):
    def __init__(self, config_entry: config_entries.ConfigEntry) -> None:
        """Initialize options flow."""
        self.config_entry = config_entry

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Manage the options."""
        # Options can be added here in the future if needed
        return self.async_create_entry(title="", data={})