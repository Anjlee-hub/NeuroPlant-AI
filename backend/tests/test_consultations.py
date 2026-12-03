from app.core.security import create_access_token
from app.models.user import User


async def _create_user(db, role: str, phone: str):
    user = User(
        phone=phone,
        name=f"Test {role.title()}",
        role=role,
        status="active",
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token, _ = create_access_token(user.id, user.role)
    headers = {"Authorization": f"Bearer {token}"}
    return user, headers


async def _create_consultation(client, farmer_headers, expert_id: int):
    return await client.post(
        "/api/v1/consultations/",
        json={
            "expert_id": expert_id,
            "subject": "Tomato leaf disease",
            "description": "Brown spots are appearing on tomato leaves.",
        },
        headers=farmer_headers,
    )


async def test_farmer_can_create_consultation_and_parties_can_list_it(
    client, db
):
    farmer, farmer_headers = await _create_user(
        db, "farmer", "919000001001"
    )
    expert, expert_headers = await _create_user(
        db, "expert", "919000001002"
    )
    outsider, outsider_headers = await _create_user(
        db, "farmer", "919000001003"
    )

    response = await _create_consultation(
        client, farmer_headers, expert.id
    )

    assert response.status_code == 200, response.text
    consultation = response.json()

    assert consultation["farmer_id"] == farmer.id
    assert consultation["expert_id"] == expert.id
    assert consultation["subject"] == "Tomato leaf disease"
    assert consultation["status"] == "pending"

    farmer_list = await client.get(
        "/api/v1/consultations/", headers=farmer_headers
    )
    expert_list = await client.get(
        "/api/v1/consultations/", headers=expert_headers
    )
    outsider_list = await client.get(
        "/api/v1/consultations/", headers=outsider_headers
    )

    assert farmer_list.status_code == 200
    assert expert_list.status_code == 200
    assert outsider_list.status_code == 200

    assert len(farmer_list.json()) == 1
    assert len(expert_list.json()) == 1
    assert outsider_list.json() == []


async def test_consultation_creation_rejects_invalid_expert(
    client, db
):
    farmer, farmer_headers = await _create_user(
        db, "farmer", "919000001004"
    )
    ordinary_user, _ = await _create_user(
        db, "farmer", "919000001005"
    )

    missing_expert = await _create_consultation(
        client, farmer_headers, 999999
    )
    non_expert_user = await _create_consultation(
        client, farmer_headers, ordinary_user.id
    )

    assert missing_expert.status_code == 404
    assert non_expert_user.status_code == 404


async def test_only_farmers_can_create_consultations(client, db):
    expert, expert_headers = await _create_user(
        db, "expert", "919000001006"
    )

    response = await _create_consultation(
        client, expert_headers, expert.id
    )

    assert response.status_code == 403


async def test_consultation_list_is_limited_to_farmer_and_expert_roles(client, db):
    _, customer_headers = await _create_user(
        db, "customer", "919000001016"
    )
    response = await client.get(
        "/api/v1/consultations/", headers=customer_headers
    )
    assert response.status_code == 403


async def test_cannot_assign_consultation_to_inactive_expert(client, db):
    _, farmer_headers = await _create_user(
        db, "farmer", "919000001017"
    )
    expert, _ = await _create_user(
        db, "expert", "919000001018"
    )
    expert.status = "suspended"
    await db.commit()

    response = await _create_consultation(client, farmer_headers, expert.id)
    assert response.status_code == 404


async def test_assigned_expert_can_update_consultation(client, db):
    farmer, farmer_headers = await _create_user(
        db, "farmer", "919000001007"
    )
    expert, expert_headers = await _create_user(
        db, "expert", "919000001008"
    )

    created = await _create_consultation(
        client, farmer_headers, expert.id
    )
    assert created.status_code == 200, created.text

    consultation_id = created.json()["id"]

    response = await client.patch(
        f"/api/v1/consultations/{consultation_id}",
        json={
            "status": "accepted",
            "expert_response": "Please upload a clearer leaf image.",
        },
        headers=expert_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "accepted"
    assert (
        response.json()["expert_response"]
        == "Please upload a clearer leaf image."
    )


async def test_other_expert_cannot_update_consultation(client, db):
    farmer, farmer_headers = await _create_user(
        db, "farmer", "919000001009"
    )
    assigned_expert, _ = await _create_user(
        db, "expert", "919000001010"
    )
    other_expert, other_headers = await _create_user(
        db, "expert", "919000001011"
    )

    created = await _create_consultation(
        client, farmer_headers, assigned_expert.id
    )
    assert created.status_code == 200, created.text

    consultation_id = created.json()["id"]

    response = await client.patch(
        f"/api/v1/consultations/{consultation_id}",
        json={"status": "completed"},
        headers=other_headers,
    )

    assert response.status_code == 404


async def test_only_experts_can_update_consultations(client, db):
    farmer, farmer_headers = await _create_user(
        db, "farmer", "919000001012"
    )
    expert, _ = await _create_user(
        db, "expert", "919000001013"
    )

    created = await _create_consultation(
        client, farmer_headers, expert.id
    )
    assert created.status_code == 200, created.text

    response = await client.patch(
        f"/api/v1/consultations/{created.json()['id']}",
        json={"status": "accepted"},
        headers=farmer_headers,
    )

    assert response.status_code == 403


async def test_invalid_consultation_status_is_rejected(client, db):
    farmer, farmer_headers = await _create_user(
        db, "farmer", "919000001014"
    )
    expert, expert_headers = await _create_user(
        db, "expert", "919000001015"
    )

    created = await _create_consultation(
        client, farmer_headers, expert.id
    )
    assert created.status_code == 200, created.text

    response = await client.patch(
        f"/api/v1/consultations/{created.json()['id']}",
        json={"status": "cancelled"},
        headers=expert_headers,
    )

    assert response.status_code == 404
