import hashlib
import secrets
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.db.utils import IntegrityError
from django.db.models import Min
from django.http import JsonResponse
from django.utils import timezone
from rest_framework import exceptions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from .models import ActivityTemplate, Couple, CoupleInvite, Objective, Task


def health(request):
    return JsonResponse({"status": "ok"})


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    email = request.data.get("email")
    password = request.data.get("password", "")
    if not isinstance(email, str) or not isinstance(password, str):
        return Response({"detail": "Informe e-mail e senha válidos."}, status=400)
    email = email.strip().lower()
    try:
        validate_email(email)
    except ValidationError:
        return Response({"detail": "Informe um e-mail válido."}, status=status.HTTP_400_BAD_REQUEST)
    if len(email) > 150:
        return Response({"detail": "O e-mail deve ter até 150 caracteres."}, status=400)
    try:
        validate_password(password, User(username=email, email=email))
    except ValidationError as error:
        return Response({"detail": list(error.messages)}, status=400)
    if User.objects.filter(email__iexact=email).exists():
        return Response({"detail": "Este e-mail já está cadastrado."}, status=status.HTTP_409_CONFLICT)
    try:
        with transaction.atomic():
            user = User.objects.create_user(username=email, email=email, password=password)
    except IntegrityError:
        return Response({"detail": "Este e-mail já está cadastrado."}, status=status.HTTP_409_CONFLICT)
    token = Token.objects.create(user=user)
    return Response({"email": email, "token": token.key}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    email = request.data.get("email")
    password = request.data.get("password")
    if not isinstance(email, str) or not isinstance(password, str):
        return Response({"detail": "E-mail ou senha incorretos."}, status=400)
    email = email.strip().lower()
    user = authenticate(request, username=email, password=password)
    if user is None:
        return Response({"detail": "E-mail ou senha incorretos."}, status=status.HTTP_400_BAD_REQUEST)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"email": email, "token": token.key})


@api_view(["POST"])
def logout(request):
    request.auth.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["POST"])
def create_invite(request):
    if request.user.couples.exists():
        return Response({"detail": "Você já participa de um espaço."}, status=400)
    couple = Couple.objects.create()
    couple.members.add(request.user)
    code = secrets.token_urlsafe(18)
    CoupleInvite.objects.create(couple=couple, code_hash=hashlib.sha256(code.encode()).hexdigest())
    return Response({"code": code}, status=201)


@api_view(["POST"])
def join_couple(request):
    code = request.data.get("code", "")
    if not isinstance(code, str):
        return Response({"detail": "Código de convite inválido."}, status=400)
    digest = hashlib.sha256(code.encode()).hexdigest()
    with transaction.atomic():
        invite = CoupleInvite.objects.select_for_update().filter(code_hash=digest, used_at__isnull=True).first()
        if not invite:
            return Response({"detail": "Código de convite inválido ou já utilizado."}, status=400)
        target = invite.couple
        current = request.user.couples.first()
        ids = sorted({target.pk, *([current.pk] if current else [])})
        couples = {item.pk: item for item in Couple.objects.select_for_update().filter(pk__in=ids).order_by("pk")}
        target = couples[target.pk]
        current = couples.get(current.pk) if current else None
        if target.members.count() >= 2:
            return Response({"detail": "Código de convite inválido ou já utilizado."}, status=400)
        if current:
            if (current.pk == target.pk or current.members.count() != 1
                    or current.objectives.exists() or current.activity_templates.exists()):
                return Response({"detail": "Este espaço já tem outra pessoa ou dados. Não é possível trocá-lo."}, status=400)
            current.members.remove(request.user)
            current.delete()
        target.members.add(request.user)
        invite.used_at = timezone.now()
        invite.save(update_fields=["used_at"])
    return Response({"members": target.members.count()})


def couple_for(user):
    return user.couples.first()


@api_view(["GET"])
def couple_status(request):
    couple = couple_for(request.user)
    if not couple:
        return Response({"has_couple": False})
    return Response({"has_couple": True, "members": list(couple.members.values("id", "email"))})


def selected_art(data, default=""):
    art = data.get("art", default)
    if art not in ("", "target", "gym", "books", "shoe", "plant", "guitar", "game", "paint", "pig",
                   "read-a", "read-b", "run-a", "run-b", "lift-a", "lift-b"):
        raise exceptions.ValidationError({"detail": "Escolha uma ilustração disponível."})
    return art


def task_data(task):
    return {"id": task.id, "objective_id": task.objective_id, "owner_id": task.owner_id,
            "art": task.art, "name": task.name, "value": task.value, "status": task.status,
            "confirmed_at": task.confirmed_at}


@api_view(["GET", "POST", "PATCH"])
def objectives(request, objective_id=None):
    couple = couple_for(request.user)
    if not couple:
        return Response({"detail": "Entre em um espaço primeiro."}, status=400)
    if request.method == "POST":
        name = request.data.get("name", "")
        if not isinstance(name, str):
            return Response({"detail": "Informe o nome do objetivo."}, status=400)
        name = name.strip()
        owner_id = request.data.get("owner_id", request.user.id)
        if type(owner_id) is not int:
            return Response({"detail": "Responsável inválido."}, status=400)
        owner = couple.members.filter(id=owner_id).first()
        if not name or not owner:
            return Response({"detail": "Informe um nome e um integrante como responsável."}, status=400)
        objective = Objective.objects.create(couple=couple, owner=owner, name=name, art=selected_art(request.data))
        return Response(objective_data(objective), status=201)
    if request.method == "PATCH":
        objective = couple.objectives.filter(id=objective_id).first()
        if not objective:
            return Response(status=404)
        fields = []
        if "name" in request.data:
            name = request.data["name"]
            if not isinstance(name, str) or not name.strip():
                return Response({"detail": "Informe o nome do objetivo."}, status=400)
            objective.name = name.strip()
            fields.append("name")
        if "art" in request.data:
            objective.art = selected_art(request.data)
            fields.append("art")
        if not fields:
            return Response({"detail": "Informe o nome do objetivo."}, status=400)
        objective.save(update_fields=fields)
        objective.refresh_from_db()
        return Response(objective_data(objective))
    return Response([objective_data(item) for item in couple.objectives.all()])


def objective_data(objective):
    return {"id": objective.id, "owner_id": objective.owner_id, "art": objective.art, "name": objective.name,
            "value": objective.value, "is_complete": objective.is_complete,
            "tasks": [task_data(task) for task in objective.tasks.all()]}


def valid_task_owner(couple, owner_id):
    return type(owner_id) is int and owner_id in couple.members.values_list("id", flat=True)


@api_view(["GET", "POST"])
def tasks(request):
    couple = couple_for(request.user)
    if not couple:
        return Response({"detail": "Entre em um espaço primeiro."}, status=400)
    if request.method == "GET":
        return Response([task_data(task) for task in Task.objects.filter(objective__couple=couple)])
    objective_id = request.data.get("objective_id")
    owner_id = request.data.get("owner_id", request.user.id)
    template_id = request.data.get("template_id")
    if type(objective_id) is not int or not valid_task_owner(couple, owner_id) or (template_id is not None and type(template_id) is not int):
        return Response({"detail": "Objetivo, responsável ou atividade inválidos."}, status=400)
    objective = couple.objectives.filter(id=objective_id).first()
    template = None
    if template_id is not None:
        template = couple.activity_templates.filter(id=template_id).first()
        if not template:
            return Response({"detail": "Escolha uma atividade salva neste espaço."}, status=400)
    name = template.name if template else request.data.get("name", "")
    value = template.value if template else request.data.get("value")
    if not isinstance(name, str):
        return Response({"detail": "Informe um nome válido para a tarefa."}, status=400)
    name = name.strip()
    if not objective or not name or type(value) is not int or value < 0:
        return Response({"detail": "Objetivo, responsável, nome e valor válido são obrigatórios."}, status=400)
    task = Task.objects.create(objective=objective, owner_id=owner_id, name=name, value=value,
                               template=template, art=selected_art(request.data))
    return Response(task_data(task), status=201)


@api_view(["PATCH", "POST"])
@transaction.atomic
def task_action(request, task_id, action=None):
    couple = couple_for(request.user)
    task = Task.objects.select_for_update().filter(id=task_id, objective__couple=couple).first()
    if not task:
        return Response(status=404)
    if action is None:
        if task.status != Task.Status.OPEN:
            return Response({"detail": "Reabra a tarefa antes de editá-la."}, status=400)
        if "name" in request.data:
            name = request.data["name"]
            if not isinstance(name, str) or not name.strip():
                return Response({"detail": "Informe o nome da tarefa."}, status=400)
            task.name = name.strip()
        if "value" in request.data:
            value = request.data["value"]
            if type(value) is not int or value < 0:
                return Response({"detail": "O valor deve ser um inteiro não negativo."}, status=400)
            task.value = value
        if "owner_id" in request.data:
            owner_id = request.data["owner_id"]
            if not valid_task_owner(couple, owner_id):
                return Response({"detail": "Escolha um responsável deste espaço."}, status=400)
            task.owner_id = owner_id
        if not task.name:
            return Response({"detail": "Informe o nome da tarefa."}, status=400)
        task.art = selected_art(request.data, task.art)
        task.save()
    elif action == "submit":
        if task.owner_id != request.user.id or task.status != Task.Status.OPEN:
            return Response({"detail": "Somente o responsável pode enviar uma tarefa aberta."}, status=400)
        task.status = Task.Status.PENDING
        task.submitted_at = timezone.now()
        task.save(update_fields=["status", "submitted_at"])
    elif action in ("confirm", "reject"):
        if task.owner_id == request.user.id or task.status != Task.Status.PENDING:
            return Response({"detail": "A outra pessoa precisa revisar uma tarefa enviada."}, status=400)
        task.status = Task.Status.COMPLETE if action == "confirm" else Task.Status.OPEN
        task.confirmed_at = timezone.now() if action == "confirm" else None
        task.save(update_fields=["status", "confirmed_at"])
    return Response(task_data(task))


@api_view(["GET", "POST", "PATCH"])
def activity_templates(request, template_id=None):
    couple = couple_for(request.user)
    if not couple:
        return Response({"detail": "Entre em um espaço primeiro."}, status=400)
    if request.method == "GET":
        return Response(list(couple.activity_templates.values("id", "name", "value")))
    if request.method == "POST":
        name, value = request.data.get("name", ""), request.data.get("value")
        if not isinstance(name, str):
            return Response({"detail": "Informe um nome válido."}, status=400)
        name = name.strip()
        if not name or type(value) is not int or value < 0:
            return Response({"detail": "Informe nome e valor válido."}, status=400)
        item = ActivityTemplate.objects.create(couple=couple, created_by=request.user, name=name, value=value)
    else:
        item = couple.activity_templates.filter(id=template_id).first()
        if not item:
            return Response(status=404)
        name, value = request.data.get("name", item.name), request.data.get("value", item.value)
        if not isinstance(name, str):
            return Response({"detail": "Informe um nome válido."}, status=400)
        name = name.strip()
        if not name or type(value) is not int or value < 0:
            return Response({"detail": "Informe nome e valor válido."}, status=400)
        item.name, item.value = name, value
        item.save(update_fields=["name", "value", "updated_at"])
    return Response({"id": item.id, "name": item.name, "value": item.value}, status=201 if request.method == "POST" else 200)


@api_view(["GET"])
def weekly_scores(request):
    couple = couple_for(request.user)
    if not couple:
        return Response({"detail": "Entre em um espaço primeiro."}, status=400)
    local_today = timezone.localtime(timezone.now(), ZoneInfo(settings.TIME_ZONE)).date()
    this_monday = local_today - timedelta(days=local_today.weekday())
    members = list(couple.members.all())
    weeks = []
    oldest_confirmation = Task.objects.filter(
        objective__couple=couple, status=Task.Status.COMPLETE,
    ).aggregate(Min("confirmed_at"))["confirmed_at__min"]
    first_monday = this_monday
    if oldest_confirmation:
        oldest_date = timezone.localtime(oldest_confirmation, ZoneInfo(settings.TIME_ZONE)).date()
        first_monday = oldest_date - timedelta(days=oldest_date.weekday())
    week_count = ((this_monday - first_monday).days // 7) + 1
    for offset in range(week_count):
        start_date = this_monday - timedelta(weeks=offset)
        start = datetime.combine(start_date, time.min, tzinfo=ZoneInfo(settings.TIME_ZONE))
        end = start + timedelta(days=7)
        scores = []
        for member in members:
            points = sum(Task.objects.filter(
                owner=member,
                objective__couple=couple,
                status=Task.Status.COMPLETE,
                confirmed_at__gte=start,
                confirmed_at__lt=end,
            ).values_list("value", flat=True))
            scores.append({"email": member.email, "points": points})
        weeks.append({"week_start": start_date.isoformat(), "scores": scores})
    return Response(weeks)
