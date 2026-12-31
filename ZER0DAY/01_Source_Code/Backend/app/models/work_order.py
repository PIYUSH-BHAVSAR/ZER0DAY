import sqlalchemy as sa

from app.core.database import Base


class WorkOrder(Base):
    __tablename__ = "work_orders"
    __table_args__ = (
        sa.UniqueConstraint("incident_id", "task_key"),
        sa.UniqueConstraint("incident_id", "id"),
        sa.Index("department_board", "department_id", "status", "due_at"),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    incident_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.incidents.id"), nullable=False
    )
    task_key = sa.Column(sa.Text, nullable=False)
    department_id = sa.Column(
        sa.Text, sa.ForeignKey("hackfusion.departments.department_id"), nullable=False
    )
    owner_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"))
    action = sa.Column(sa.Text, nullable=False)
    status = sa.Column(sa.Text, nullable=False)
    due_at = sa.Column(sa.DateTime(timezone=True), nullable=False)
    priority = sa.Column(sa.Text, nullable=False)
    revision = sa.Column(sa.Integer, nullable=False)


class TaskDependency(Base):
    __tablename__ = "task_dependencies"
    __table_args__ = (
        sa.CheckConstraint("task_id <> prerequisite_id"),
        sa.ForeignKeyConstraint(
            ["incident_id", "task_id"],
            ["hackfusion.work_orders.incident_id", "hackfusion.work_orders.id"],
        ),
        sa.ForeignKeyConstraint(
            ["incident_id", "prerequisite_id"],
            ["hackfusion.work_orders.incident_id", "hackfusion.work_orders.id"],
        ),
    )
    incident_id = sa.Column(sa.Uuid, nullable=False)
    task_id = sa.Column(sa.Uuid, primary_key=True)
    prerequisite_id = sa.Column(sa.Uuid, primary_key=True)


class Transfer(Base):
    __tablename__ = "transfer_history"
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    task_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.work_orders.id"), nullable=False
    )
    from_department = sa.Column(
        sa.Text, sa.ForeignKey("hackfusion.departments.department_id"), nullable=False
    )
    to_department = sa.Column(
        sa.Text, sa.ForeignKey("hackfusion.departments.department_id"), nullable=False
    )
    actor_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"), nullable=False)
    reason = sa.Column(sa.Text, nullable=False)
    revision = sa.Column(sa.Integer, nullable=False)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
