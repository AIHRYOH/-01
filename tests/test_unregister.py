from copy import deepcopy

import pytest
from fastapi.testclient import TestClient

from src.app import activities, app


@pytest.fixture
def client():
    original = deepcopy(activities)
    with TestClient(app) as test_client:
        yield test_client
    activities.clear()
    activities.update(original)


def test_unregister_removes_only_selected_participant(client):
    response = client.delete(
        "/activities/Chess%20Club/signup", params={"email": "michael@mergington.edu"}
    )

    assert response.status_code == 200
    updated = client.get("/activities").json()
    assert updated["Chess Club"]["participants"] == ["daniel@mergington.edu"]
    assert updated["Programming Class"]["participants"] == [
        "emma@mergington.edu", "sophia@mergington.edu"
    ]

    response = client.delete(
        "/activities/Chess%20Club/signup", params={"email": "daniel@mergington.edu"}
    )
    assert response.status_code == 200
    assert client.get("/activities").json()["Chess Club"]["participants"] == []


@pytest.mark.parametrize(
    ("activity", "email", "detail"),
    [
        ("Missing", "michael@mergington.edu", "Activity not found"),
        ("Chess Club", "unknown@mergington.edu", "Participant not found"),
    ],
)
def test_unregister_missing_entry_does_not_change_activities(client, activity, email, detail):
    original = deepcopy(activities)
    response = client.delete(f"/activities/{activity}/signup", params={"email": email})

    assert response.status_code == 404
    assert response.json()["detail"] == detail
    assert activities == original
