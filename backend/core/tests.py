from django.test import TestCase

# Create your tests here.
from datetime import datetime, timezone as datetime_timezone
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient


class HealthEndpointTests(TestCase):
    def test_health_endpoint_reports_service_available(self):
        response = self.client.get(reverse("health"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})


class AccountTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_partner_can_register_with_email_and_password(self):
        response = self.client.post("/api/auth/register/", {
            "email": "ana@example.com",
            "password": "A-strong-passphrase-123",
        }, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["email"], "ana@example.com")
        self.assertTrue(response.data["token"])
        self.assertTrue(User.objects.filter(email="ana@example.com").exists())

    def test_partner_can_sign_in_and_sign_out(self):
        registered = self.register("ana@example.com")
        rejected = self.client.post("/api/auth/login/", {
            "email": "ana@example.com", "password": "wrong-password",
        }, format="json")
        signed_in = self.client.post("/api/auth/login/", {
            "email": "ANA@example.com", "password": "A-strong-passphrase-123",
        }, format="json")

        self.assertEqual(rejected.status_code, 400)
        self.assertEqual(signed_in.status_code, 200)
        self.assertEqual(signed_in.data["token"], registered.data["token"])
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {signed_in.data['token']}")
        signed_out = self.client.post("/api/auth/logout/", {}, format="json")
        self.assertEqual(signed_out.status_code, 204)
        self.assertEqual(self.client.get("/api/couple/").status_code, 401)

    def test_invite_code_joins_two_partners_to_one_private_space(self):
        first = self.register("ana@example.com")
        second = self.register("bia@example.com")
        first_token = first.data["token"]
        second_token = second.data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {first_token}")
        invite = self.client.post("/api/couple/invite/", {}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {second_token}")
        joined = self.client.post("/api/couple/join/", {"code": invite.data["code"]}, format="json")

        self.assertEqual(invite.status_code, 201)
        self.assertEqual(joined.status_code, 200)
        self.assertEqual(joined.data["members"], 2)
        self.assertEqual(self.client.post("/api/couple/join/", {"code": invite.data["code"]}, format="json").status_code, 400)

    def test_partner_can_recover_from_an_empty_space_and_old_invite_stops_working(self):
        partner = self.register("ana@example.com")
        joined = self.register("bia@example.com")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {partner.data['token']}")
        target_invite = self.client.post("/api/couple/invite/", {}, format="json").data["code"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {joined.data['token']}")
        old_invite = self.client.post("/api/couple/invite/", {}, format="json").data["code"]
        recovery = self.client.post("/api/couple/join/", {"code": target_invite}, format="json")
        self.assertEqual(recovery.status_code, 200)
        self.assertEqual(recovery.data["members"], 2)
        self.assertEqual(self.client.post("/api/couple/join/", {"code": old_invite}, format="json").status_code, 400)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {partner.data['token']}")
        goal = self.client.post("/api/objectives/", {"name": "Ler"}, format="json").data
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {joined.data['token']}")
        self.assertEqual(self.client.get("/api/objectives/").data[0]["id"], goal["id"])

    def test_recovery_rejects_invalid_codes_and_spaces_with_data_without_changes(self):
        partner = self.register("ana@example.com")
        user = self.register("bia@example.com")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {partner.data['token']}")
        invite = self.client.post("/api/couple/invite/", {}, format="json").data["code"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {user.data['token']}")
        old_invite = self.client.post("/api/couple/invite/", {}, format="json").data["code"]
        self.assertEqual(self.client.post("/api/couple/join/", {"code": "invalid"}).status_code, 400)
        self.assertEqual(self.client.get("/api/couple/").data["has_couple"], True)
        goal = self.client.post("/api/objectives/", {"name": "Existing"}, format="json").data
        rejected = self.client.post("/api/couple/join/", {"code": invite}, format="json")
        self.assertEqual(rejected.status_code, 400)
        self.assertEqual(self.client.get("/api/objectives/").data[0]["id"], goal["id"])
        self.assertEqual(self.client.post("/api/couple/join/", {"code": old_invite}).status_code, 400)

    def register(self, email):
        return self.client.post("/api/auth/register/", {
            "email": email, "password": "A-strong-passphrase-123",
        }, format="json")

    def test_confirmed_task_updates_objective_and_template_use_is_a_snapshot(self):
        first = self.register("ana@example.com")
        second = self.register("bia@example.com")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {first.data['token']}")
        invite = self.client.post("/api/couple/invite/", {}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {second.data['token']}")
        self.client.post("/api/couple/join/", {"code": invite.data["code"]}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {first.data['token']}")
        objective = self.client.post("/api/objectives/", {"name": "Estudar"}, format="json").data
        template = self.client.post("/api/activity-templates/", {"name": "Estudar sessão", "value": 5}, format="json").data
        task = self.client.post("/api/tasks/", {"objective_id": objective["id"], "template_id": template["id"]}, format="json").data
        self.client.post(f"/api/tasks/{task['id']}/submit/", {}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {second.data['token']}")
        confirmed = self.client.post(f"/api/tasks/{task['id']}/confirm/", {}, format="json")
        self.client.patch(f"/api/activity-templates/{template['id']}/", {"name": "Estudo", "value": 9}, format="json")
        task_after = self.client.get("/api/tasks/").data[0]
        objective_after = self.client.get("/api/objectives/").data[0]
        weekly = self.client.get("/api/scores/weekly/").data

        self.assertEqual(confirmed.data["status"], "complete")
        self.assertEqual((task_after["name"], task_after["value"]), ("Estudar sessão", 5))
        self.assertEqual((objective_after["value"], objective_after["is_complete"]), (5, True))
        self.assertEqual(weekly[0]["scores"][0]["points"], 5)

        repeated = self.client.post("/api/tasks/", {
            "objective_id": objective["id"], "template_id": template["id"],
        }, format="json").data
        self.assertNotEqual(repeated["id"], task["id"])
        self.assertEqual((repeated["name"], repeated["value"], repeated["status"]), ("Estudo", 9, "open"))
        self.client.post(f"/api/tasks/{repeated['id']}/submit/", {}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {first.data['token']}")
        self.client.post(f"/api/tasks/{repeated['id']}/confirm/", {}, format="json")
        scores = self.client.get("/api/scores/weekly/").data[0]["scores"]
        self.assertEqual({s["email"]: s["points"] for s in scores}, {"ana@example.com": 5, "bia@example.com": 9})
        self.assertEqual(self.client.get("/api/objectives/").data[0]["value"], 14)

    def test_rejected_task_returns_to_open_and_other_couple_cannot_read_it(self):
        first = self.register("ana@example.com")
        second = self.register("bia@example.com")
        third = self.register("caio@example.com")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {first.data['token']}")
        invite = self.client.post("/api/couple/invite/", {}, format="json")
        objective = self.client.post("/api/objectives/", {"name": "Ler"}, format="json").data
        task = self.client.post("/api/tasks/", {"objective_id": objective["id"], "name": "Ler um capítulo", "value": 2}, format="json").data
        self.client.post("/api/tasks/%s/submit/" % task["id"], {}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {second.data['token']}")
        self.client.post("/api/couple/join/", {"code": invite.data["code"]}, format="json")
        rejected = self.client.post("/api/tasks/%s/reject/" % task["id"], {}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {third.data['token']}")
        outsider_objectives = self.client.post("/api/couple/invite/", {}, format="json")
        outsider_list = self.client.get("/api/objectives/")

        self.assertEqual(rejected.data["status"], "open")
        self.assertEqual(outsider_objectives.status_code, 201)
        self.assertEqual(outsider_list.data, [])

    def test_confirmations_at_monday_midnight_are_counted_in_the_new_week(self):
        first = self.register("ana@example.com")
        second = self.register("bia@example.com")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {first.data['token']}")
        invite = self.client.post("/api/couple/invite/", {}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {second.data['token']}")
        self.client.post("/api/couple/join/", {"code": invite.data["code"]}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {first.data['token']}")
        objective = self.client.post("/api/objectives/", {"name": "Estudar"}, format="json").data
        before = self.client.post("/api/tasks/", {
            "objective_id": objective["id"], "name": "Revisar domingo", "value": 3,
        }, format="json").data
        after = self.client.post("/api/tasks/", {
            "objective_id": objective["id"], "name": "Estudar segunda", "value": 5,
        }, format="json").data
        self.client.post(f"/api/tasks/{before['id']}/submit/", {}, format="json")
        self.client.post(f"/api/tasks/{after['id']}/submit/", {}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {second.data['token']}")

        with patch("core.views.timezone.now", return_value=datetime(2026, 12, 7, 2, 59, tzinfo=datetime_timezone.utc)):
            self.client.post(f"/api/tasks/{before['id']}/confirm/", {}, format="json")
        with patch("core.views.timezone.now", return_value=datetime(2026, 12, 7, 3, 0, tzinfo=datetime_timezone.utc)):
            self.client.post(f"/api/tasks/{after['id']}/confirm/", {}, format="json")
            weekly = self.client.get("/api/scores/weekly/").data

        self.assertEqual(weekly[0]["week_start"], "2026-12-07")
        self.assertEqual(weekly[0]["scores"][0]["points"], 5)
        self.assertEqual(weekly[1]["week_start"], "2026-11-30")
        self.assertEqual(weekly[1]["scores"][0]["points"], 3)

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {first.data['token']}")
        with patch("core.views.timezone.now", return_value=datetime(2026, 12, 28, 3, 0, tzinfo=datetime_timezone.utc)):
            history = self.client.get("/api/scores/weekly/").data
        self.assertEqual([week["week_start"] for week in history], [
            "2026-12-28", "2026-12-21", "2026-12-14", "2026-12-07", "2026-11-30",
        ])
        self.assertEqual(history[-2:], weekly)
        self.assertEqual([score["points"] for score in history[0]["scores"]], [0, 0])

    def test_partners_edit_tasks_and_share_objective_totals(self):
        ana = self.register("ana@example.com").data["token"]
        bia = self.register("bia@example.com").data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {ana}")
        invite = self.client.post("/api/couple/invite/", {}, format="json").data
        goal = self.client.post("/api/objectives/", {"name": "Ler"}, format="json").data
        self.assertFalse(goal["is_complete"])
        task = self.client.post("/api/tasks/", {
            "objective_id": goal["id"], "name": "Livro", "value": 2,
        }, format="json").data

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {bia}")
        self.client.post("/api/couple/join/", {"code": invite["code"]}, format="json")
        other = self.client.post("/api/tasks/", {
            "objective_id": goal["id"], "name": "Artigo", "value": 3,
        }, format="json").data
        url = f"/api/tasks/{task['id']}/"
        edited = self.client.patch(url, {
            "name": "Capítulo", "owner_id": other["owner_id"], "value": 5,
        }, format="json")
        self.assertEqual(edited.data["owner_id"], other["owner_id"])
        self.assertEqual(self.client.patch(url, {"owner_id": -1, "value": 99}, format="json").status_code, 400)
        self.client.post(url + "submit/", {}, format="json")

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {ana}")
        self.assertEqual(self.client.post(url + "confirm/", {}, format="json").status_code, 200)
        saved = self.client.get("/api/objectives/").data[0]
        self.assertEqual(saved["value"], 8)
        self.assertFalse(saved["is_complete"])
        self.assertIn("Capítulo", [item["name"] for item in saved["tasks"]])

    def test_only_partner_confirmation_scores_the_corrected_task_once(self):
        owner = self.register("ana@example.com").data["token"]
        partner = self.register("bia@example.com").data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {owner}")
        invite = self.client.post("/api/couple/invite/", {}, format="json").data
        goal = self.client.post("/api/objectives/", {"name": "Estudar"}, format="json").data
        task = self.client.post("/api/tasks/", {
            "objective_id": goal["id"], "name": "Revisar", "value": 4,
        }, format="json").data
        url = f"/api/tasks/{task['id']}/"

        def scores():
            week = self.client.get("/api/scores/weekly/").data[0]
            return {score["email"]: score["points"] for score in week["scores"]}

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {partner}")
        self.client.post("/api/couple/join/", {"code": invite["code"]}, format="json")
        self.assertEqual(self.client.post(url + "submit/").status_code, 400)

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {owner}")
        self.assertEqual(self.client.post(url + "submit/").data["status"], "pending")
        self.assertEqual(self.client.patch(url, {"value": 7}, format="json").status_code, 400)
        self.assertEqual(self.client.post(url + "confirm/").status_code, 400)
        self.assertEqual(self.client.post(url + "reject/").status_code, 400)
        self.assertEqual(scores(), {"ana@example.com": 0, "bia@example.com": 0})

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {partner}")
        self.assertEqual(self.client.post(url + "reject/").data["status"], "open")
        self.assertEqual(scores(), {"ana@example.com": 0, "bia@example.com": 0})

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {owner}")
        self.assertEqual(self.client.patch(url, {"value": 7}, format="json").status_code, 200)
        self.assertEqual(self.client.post(url + "submit/").data["status"], "pending")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {partner}")
        self.assertEqual(self.client.post(url + "confirm/").data["status"], "complete")
        self.assertEqual(self.client.post(url + "confirm/").status_code, 400)
        self.assertEqual(self.client.patch(url, {"value": 9}, format="json").status_code, 400)
        self.assertEqual(scores(), {"ana@example.com": 7, "bia@example.com": 0})

    def test_missing_template_does_not_create_a_custom_task(self):
        token = self.register("ana@example.com").data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        self.client.post("/api/couple/invite/", {}, format="json")
        goal = self.client.post("/api/objectives/", {"name": "Ler"}, format="json").data
        response = self.client.post("/api/tasks/", {
            "objective_id": goal["id"], "template_id": 999, "name": "Livro", "value": 5,
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.client.get("/api/tasks/").data, [])

    def test_partners_share_validated_objective_and_task_art(self):
        ana = self.register("ana@example.com").data["token"]
        bia = self.register("bia@example.com").data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {ana}")
        invite = self.client.post("/api/couple/invite/", {}, format="json").data
        goal = self.client.post("/api/objectives/", {"name": "Ler", "art": "books"}, format="json").data
        task = self.client.post("/api/tasks/", {
            "objective_id": goal["id"], "name": "Capítulo", "value": 4, "art": "read-a",
        }, format="json").data
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {bia}")
        self.client.post("/api/couple/join/", {"code": invite["code"]}, format="json")
        shared = self.client.get("/api/objectives/").data[0]
        self.assertEqual(shared["art"], "books")
        self.assertEqual(shared["tasks"][0]["art"], "read-a")
        url = f"/api/tasks/{task['id']}/"
        self.assertEqual(self.client.patch(url, {"art": "invalid"}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(url, {"art": "read-b"}, format="json").data["art"], "read-b")
        updated = self.client.patch(f"/api/objectives/{goal['id']}/", {"name": "Livros"}, format="json")
        self.assertEqual(updated.data["art"], "books")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {ana}")
        changed = self.client.patch(f"/api/objectives/{goal['id']}/", {"art": "read-a"}, format="json")
        self.assertEqual(changed.status_code, 200)
        self.assertEqual((changed.data["name"], changed.data["art"]), ("Livros", "read-a"))
