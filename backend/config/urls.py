"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path
from django.views.generic import TemplateView
from core.views import activity_templates, couple_status, create_invite, health, join_couple, login, logout, objectives, register, task_action, tasks, weekly_scores

urlpatterns = [
    path('', TemplateView.as_view(template_name='index.html'), name='app'),
    path('admin/', admin.site.urls),
    path('api/health/', health, name='health'),
    path('api/auth/register/', register, name='register'),
    path('api/auth/login/', login, name='login'),
    path('api/auth/logout/', logout, name='logout'),
    path('api/couple/invite/', create_invite, name='create-invite'),
    path('api/couple/join/', join_couple, name='join-couple'),
    path('api/couple/', couple_status, name='couple-status'),
    path('api/objectives/', objectives, name='objectives'),
    path('api/objectives/<int:objective_id>/', objectives, name='objective'),
    path('api/tasks/', tasks, name='tasks'),
    path('api/tasks/<int:task_id>/', task_action, name='task'),
    path('api/tasks/<int:task_id>/<str:action>/', task_action, name='task-action'),
    path('api/activity-templates/', activity_templates, name='activity-templates'),
    path('api/activity-templates/<int:template_id>/', activity_templates, name='activity-template'),
    path('api/scores/weekly/', weekly_scores, name='weekly-scores'),
]
