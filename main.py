class Player:
    def __init__(self,
                name:str,
                points:int,
                tasks:list,
                objective:str):

        self.name = name
        self.points = points
        self.tasks = tasks
        self.objective = objective


class Task:
    def __init__(self,
                owner:str,
                value:int,
                name:str,
                is_completed:bool):
        
        self.owner = owner
        self.value = value
        self.name = name
        self.is_completed = is_completed

class Objective(Task):

    def __init__(self,
                owner,
                value,
                name,
                is_completed,
                completetion:int):
        
        super().__init__(owner, value, name, is_completed)

        self.completetion = completetion

    def put_value(self, task_value):
        self.value += task_value
        return True


class Game:
    def __init__(self,winner:Player,player1:Player, player2:Player):
        self.winner = winner
        self.player1 = player1
        self.player2 = player2

    def create_objective(self,
                         owner:str,
                         )

    def create_task(self,
                    task_owner:str,
                    task_value:int,
                    task_name:str):
        task = Task(task_owner,task_value,task_name,False)
        if(self.player2.name == task_owner):
            self.player2.tasks.append(task)
        elif(self.player1.name == task_owner):
            self.player1.tasks.append(task)

        
    def complete_task(self,who_completed:Player,task:Task, goal:Objective):
        if(task.owner != who_completed):
            return False
        who_completed.points += task.value
        task.is_completed = True
        return True
        