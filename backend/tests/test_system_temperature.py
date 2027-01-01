import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from pulse.system.service import _get_temperature_info


def reading(current, label=""):
    return SimpleNamespace(current=current, label=label)


class TemperatureTests(unittest.TestCase):
    def get_info(self, readings):
        with patch("pulse.system.service.psutil.sensors_temperatures",
                   return_value=readings, create=True):
            return _get_temperature_info()

    def test_skips_invalid_readings_to_find_valid_sensor(self):
        info = self.get_info({
            "empty": [],
            "coretemp": [reading(float("nan")), reading(float("inf")), reading(42.5, "Core 1")],
        })
        self.assertTrue(info.available)
        self.assertEqual(info.celsius, 42.5)
        self.assertEqual(info.label, "Core 1")
        json.dumps(info.model_dump(), allow_nan=False)

    def test_only_invalid_readings_are_unavailable_and_json_safe(self):
        info = self.get_info({
            "sensor": [reading(None), reading(float("nan")), reading(float("-inf"))],
        })
        self.assertFalse(info.available)
        self.assertIsNone(info.celsius)
        self.assertIsNone(info.label)
        json.dumps(info.model_dump(), allow_nan=False)

    def test_zero_is_a_valid_reading(self):
        info = self.get_info({"sensor": [reading(0.0)]})
        self.assertTrue(info.available)
        self.assertEqual(info.celsius, 0.0)
        self.assertEqual(info.label, "sensor")

    def test_empty_readings_are_unavailable(self):
        self.assertFalse(self.get_info({"sensor": []}).available)


if __name__ == "__main__":
    unittest.main()
