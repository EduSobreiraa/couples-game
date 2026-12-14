from django.db import models

# Create your models here.
from django.conf import settings
from django.db import models


class Couple(models.Model):
    members = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name="couples")
    created_at = models.DateTimeField(auto_now_add=True)


class CoupleInvite(models.Model):
    couple = models.ForeignKey(Couple, on_delete=models.CASCADE, related_name="invites")
    code_hash = models.CharField(max_length=64, unique=True)
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Objective(models.Model):
    couple = models.ForeignKey(Couple, on_delete=models.CASCADE, related_name="objectives")
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="objectives")
    art = models.CharField(max_length=16, blank=True, default="")
    name = models.CharField(max_length=160)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def value(self):
        return sum(task.value for task in self.tasks.all())

    @property
    def is_complete(self):
        tasks = list(self.tasks.all())
        return bool(tasks) and all(task.status == Task.Status.COMPLETE for task in tasks)


class ActivityTemplate(models.Model):
    couple = models.ForeignKey(Couple, on_delete=models.CASCADE, related_name="activity_templates")
    name = models.CharField(max_length=160)
    value = models.PositiveIntegerField()
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    updated_at = models.DateTimeField(auto_now=True)


class Task(models.Model):
    class Status(models.TextChoices):
        OPEN = "open", "Aberta"
        PENDING = "pending", "Aguardando confirmação"
        COMPLETE = "complete", "Concluída"

    objective = models.ForeignKey(Objective, on_delete=models.CASCADE, related_name="tasks")
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="owned_tasks")
    art = models.CharField(max_length=16, blank=True, default="")
    name = models.CharField(max_length=160)
    value = models.PositiveIntegerField()
    template = models.ForeignKey(ActivityTemplate, null=True, blank=True, on_delete=models.SET_NULL)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)
