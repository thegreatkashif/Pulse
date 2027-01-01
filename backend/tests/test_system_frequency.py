import json
import unittest

import psutil
from types import SimpleNamespace
from unittest.mock import patch

from pulse.system.service import get_system_info


class FrequencyTests(unittest.TestCase):
    def get_info(self, frequency=None, error=None):
        memory = SimpleNamespace(total=8192, available=4096, used=4096, percent=50.0)
        disk = SimpleNamespace(total=16384, used=8192, free=8192, percent=50.0)
        with (
            patch("pulse.system.service.psutil.cpu_freq", return_value=frequency,
                  side_effect=error),
            patch("pulse.system.service.psutil.virtual_memory", return_value=memory),
            patch("pulse.system.service.psutil.disk_usage", return_value=disk),
            patch("pulse.system.service.psutil.boot_time", return_value=1000),
            patch("pulse.system.service.psutil.sensors_temperatures",
                  return_value={}, create=True),
        ):
            return get_system_info()

    def test_unavailable_frequency_keeps_system_report_json_safe(self):
        for value in (None, SimpleNamespace(current=None), SimpleNamespace(current=0.0),
                      SimpleNamespace(current=-1.0), SimpleNamespace(current=float("nan")),
                      SimpleNamespace(current=float("inf"))):
            with self.subTest(value=value):
                info = self.get_info(value)
                self.assertIsNone(info.cpu.frequency_mhz)
                self.assertGreater(info.memory.total_bytes, 0)
                json.dumps(info.model_dump(), allow_nan=False)

    def test_frequency_sensor_error_does_not_break_system_report(self):
        for error in (OSError("fixture unavailable"), NotImplementedError(), psutil.AccessDenied()):
            with self.subTest(error=type(error)):
                info = self.get_info(error=error)
                self.assertIsNone(info.cpu.frequency_mhz)
                json.dumps(info.model_dump(), allow_nan=False)

    def test_finite_positive_frequency_is_preserved(self):
        info = self.get_info(SimpleNamespace(current=2400.5))
        self.assertEqual(info.cpu.frequency_mhz, 2400.5)


if __name__ == "__main__":
    unittest.main()
