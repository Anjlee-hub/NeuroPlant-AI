from app.models.consultation import Consultation
from app.models.user import ExpertProfile, User
from app.schemas.consultation import ConsultationCreate, ConsultationUpdate
from app.services import consultations


async def _make_user(db, role, phone, status="active"):
    user = User(
        phone=phone,
        name=f"Test {role}",
        role=role,
        status=status,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def _make_consultation(db, farmer, expert):
    data = ConsultationCreate(
        expert_id=expert.id,
        subject="Tomato leaf disease",
        description="Brown spots on tomato leaves.",
    )
    return await consultations.create_consultation(db, farmer.id, data)


async def test_service_rejects_consultation_for_non_expert(db):
    farmer = await _make_user(db, "farmer", "919000002001")
    another_farmer = await _make_user(db, "farmer", "919000002002")

    data = ConsultationCreate(
        expert_id=another_farmer.id,
        subject="Plant disease",
        description="Need help identifying a disease.",
    )

    result = await consultations.create_consultation(db, farmer.id, data)

    assert result is None


async def test_service_rejects_update_from_unassigned_expert(db):
    farmer = await _make_user(db, "farmer", "919000002003")
    assigned = await _make_user(db, "expert", "919000002004")
    other = await _make_user(db, "expert", "919000002005")

    consultation = await _make_consultation(db, farmer, assigned)

    result = await consultations.update_consultation(
        db,
        consultation.id,
        other.id,
        ConsultationUpdate(status="accepted"),
    )

    assert result is None


async def test_service_rejects_invalid_status_without_changing_record(db):
    farmer = await _make_user(db, "farmer", "919000002006")
    expert = await _make_user(db, "expert", "919000002007")

    consultation = await _make_consultation(db, farmer, expert)

    result = await consultations.update_consultation(
        db,
        consultation.id,
        expert.id,
        ConsultationUpdate(status="cancelled"),
    )

    assert result is None

    await db.refresh(consultation)
    assert consultation.status == "pending"


async def test_service_returns_none_for_missing_consultation(db):
    expert = await _make_user(db, "expert", "919000002008")

    result = await consultations.update_consultation(
        db,
        999999,
        expert.id,
        ConsultationUpdate(status="accepted"),
    )

    assert result is None


async def test_service_lists_only_consultations_involving_user(db):
    farmer = await _make_user(db, "farmer", "919000002009")
    expert = await _make_user(db, "expert", "919000002010")
    outsider = await _make_user(db, "farmer", "919000002011")

    consultation = await _make_consultation(db, farmer, expert)

    farmer_records = await consultations.get_user_consultations(
        db, farmer.id
    )
    expert_records = await consultations.get_user_consultations(
        db, expert.id
    )
    outsider_records = await consultations.get_user_consultations(
        db, outsider.id
    )

    assert [item.id for item in farmer_records] == [consultation.id]
    assert [item.id for item in expert_records] == [consultation.id]
    assert outsider_records == []


async def test_get_experts_returns_only_active_expert_profiles(db):
    active_expert = await _make_user(
        db, "expert", "919000002012", "active"
    )
    inactive_expert = await _make_user(
        db, "expert", "919000002013", "inactive"
    )

    db.add_all([
        ExpertProfile(
            user_id=active_expert.id,
            specialization="Plant pathology",
        ),
        ExpertProfile(
            user_id=inactive_expert.id,
            specialization="Agronomy",
        ),
    ])
    await db.commit()

    results = await consultations.get_experts(db)

    returned_user_ids = [user.id for profile, user in results]

    assert active_expert.id in returned_user_ids
    assert inactive_expert.id not in returned_user_ids
async def test_get_experts_excludes_active_non_expert_profiles(db):
    active_farmer = await _make_user(
        db, "farmer", "919000002014", "active"
    )

    db.add(
        ExpertProfile(
            user_id=active_farmer.id,
            specialization="Incorrect role profile",
        )
    )
    await db.commit()

    results = await consultations.get_experts(db)

    returned_user_ids = [user.id for profile, user in results]

    assert active_farmer.id not in returned_user_ids
