"""Recent-history endpoints must always use bounded SQLite queries."""

import pytest
from fastapi.testclient import TestClient

from pulse.database.db import insert_alert, insert_dns_query
from pulse.main import app

client = TestClient(app)


@pytest.mark.parametrize("route", ["/api/dns/recent", "/api/security/alerts"])
@pytest.mark.parametrize("limit", [-1, -100, 1001])
def test_history_rejects_unbounded_limits(route, limit):
    response = client.get(route, params={"limit": limit})
    assert response.status_code == 422


@pytest.mark.parametrize("route", ["/api/dns/recent", "/api/security/alerts"])
@pytest.mark.parametrize("limit, expected", [(0, []), (1, [2.0]), (1000, [2.0, 1.0])])
def test_history_limit_preserves_recent_first(route, limit, expected):
    for timestamp in (1.0, 2.0):
        insert_dns_query(timestamp, "example.test", None)
        insert_alert(timestamp, "low", "test", "fixture")
    response = client.get(route, params={"limit": limit})
    assert response.status_code == 200
    assert [row["timestamp"] for row in response.json()] == expected
