"""Initial private application tables. PostgreSQL 15+."""

from alembic import op

revision = "0001_foundation"
down_revision = None


def upgrade():
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    op.execute("SET LOCAL search_path = pg_catalog, public, extensions")
    op.execute("""CREATE TABLE hackfusion.departments (
	department_id TEXT NOT NULL,
	department_name TEXT NOT NULL,
	service_scope TEXT NOT NULL,
	jurisdiction_type TEXT NOT NULL,
	jurisdiction_mapping TEXT NOT NULL,
	contact_email_demo TEXT NOT NULL,
	contact_channel TEXT NOT NULL,
	mock_webhook_id TEXT NOT NULL,
	is_real_contact BOOLEAN NOT NULL,
	notes TEXT NOT NULL,
	PRIMARY KEY (department_id)
)""")
    op.execute("""CREATE TABLE hackfusion.incidents (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	category_id TEXT NOT NULL,
	locality TEXT NOT NULL,
	opened_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	closed_at TIMESTAMP WITH TIME ZONE,
	previous_id UUID,
	PRIMARY KEY (id),
	FOREIGN KEY(previous_id) REFERENCES hackfusion.incidents (id)
)""")
    op.execute(
        """CREATE INDEX incident_candidates ON hackfusion.incidents (category_id, locality, opened_at)"""
    )
    op.execute("""CREATE TABLE hackfusion.jobs (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	job_key TEXT NOT NULL,
	kind TEXT NOT NULL,
	due_at TIMESTAMP WITH TIME ZONE NOT NULL,
	lease_until TIMESTAMP WITH TIME ZONE,
	worker TEXT,
	payload JSONB NOT NULL,
	status TEXT NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (job_key)
)""")
    op.execute("""CREATE TABLE hackfusion.knowledge_documents (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	issuer TEXT NOT NULL,
	title TEXT NOT NULL,
	source TEXT NOT NULL,
	version TEXT NOT NULL,
	scope TEXT NOT NULL,
	effective_date DATE NOT NULL,
	approved_at TIMESTAMP WITH TIME ZONE NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (source, version)
)""")
    op.execute("""CREATE TABLE hackfusion.policy_versions (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	sequence INTEGER NOT NULL,
	checksum TEXT NOT NULL,
	active BOOLEAN NOT NULL,
	applied_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	configuration JSONB NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (sequence),
	UNIQUE (checksum)
)""")
    op.execute(
        """CREATE UNIQUE INDEX one_active_policy ON hackfusion.policy_versions (active) WHERE active"""
    )
    op.execute("""CREATE TABLE hackfusion.seed_batches (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	checksum TEXT NOT NULL,
	source TEXT NOT NULL,
	counts JSONB NOT NULL,
	imported_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (checksum)
)""")
    op.execute("""CREATE TABLE hackfusion.users (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	subject TEXT NOT NULL,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (subject)
)""")
    op.execute("""CREATE TABLE hackfusion.category_policies (
	version_id UUID NOT NULL,
	required_fields JSONB NOT NULL,
	category_id TEXT NOT NULL,
	category TEXT NOT NULL,
	subcategory TEXT NOT NULL,
	responsible_department_id TEXT NOT NULL,
	responsible_department TEXT NOT NULL,
	default_assignee TEXT NOT NULL,
	sla_days INTEGER NOT NULL,
	sensitive BOOLEAN NOT NULL,
	identity_hiding BOOLEAN NOT NULL,
	default_priority TEXT NOT NULL,
	auto_resolution_allowed BOOLEAN NOT NULL,
	policy_note TEXT NOT NULL,
	PRIMARY KEY (version_id, category_id),
	CHECK (sla_days > 0),
	CHECK (NOT (auto_resolution_allowed AND (sensitive OR identity_hiding))),
	FOREIGN KEY(version_id) REFERENCES hackfusion.policy_versions (id),
	FOREIGN KEY(responsible_department_id) REFERENCES hackfusion.departments (department_id)
)""")
    op.execute(
        """CREATE INDEX policy_department ON hackfusion.category_policies (responsible_department_id)"""
    )
    op.execute("""CREATE TABLE hackfusion.channel_links (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	user_id UUID NOT NULL,
	provider TEXT NOT NULL,
	subject TEXT NOT NULL,
	verified_at TIMESTAMP WITH TIME ZONE NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (provider, subject),
	FOREIGN KEY(user_id) REFERENCES hackfusion.users (id)
)""")
    op.execute("""CREATE TABLE hackfusion.conversation_sessions (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	citizen_id UUID NOT NULL,
	language TEXT NOT NULL,
	channel TEXT NOT NULL,
	draft JSONB NOT NULL,
	schema_version INTEGER NOT NULL,
	revision INTEGER NOT NULL,
	confirmed_at TIMESTAMP WITH TIME ZONE,
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (id, citizen_id),
	CHECK (revision >= 0),
	FOREIGN KEY(citizen_id) REFERENCES hackfusion.users (id)
)""")
    op.execute("""CREATE TABLE hackfusion.knowledge_chunks (
	document_id UUID NOT NULL,
	chunk_number INTEGER NOT NULL,
	model_version TEXT NOT NULL,
	page_start INTEGER NOT NULL,
	page_end INTEGER NOT NULL,
	content TEXT NOT NULL,
	embedding VECTOR NOT NULL,
	PRIMARY KEY (document_id, chunk_number, model_version),
	CHECK (page_start > 0 AND page_end >= page_start),
	FOREIGN KEY(document_id) REFERENCES hackfusion.knowledge_documents (id)
)""")
    op.execute("""CREATE TABLE hackfusion.role_grants (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	user_id UUID NOT NULL,
	role TEXT NOT NULL,
	department_id TEXT,
	PRIMARY KEY (id),
	UNIQUE NULLS NOT DISTINCT (user_id, role, department_id),
	FOREIGN KEY(user_id) REFERENCES hackfusion.users (id),
	FOREIGN KEY(department_id) REFERENCES hackfusion.departments (department_id)
)""")
    op.execute("""CREATE TABLE hackfusion.work_orders (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	incident_id UUID NOT NULL,
	task_key TEXT NOT NULL,
	department_id TEXT NOT NULL,
	owner_id UUID,
	action TEXT NOT NULL,
	status TEXT NOT NULL,
	due_at TIMESTAMP WITH TIME ZONE NOT NULL,
	priority TEXT NOT NULL,
	revision INTEGER NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (incident_id, task_key),
	UNIQUE (incident_id, id),
	FOREIGN KEY(incident_id) REFERENCES hackfusion.incidents (id),
	FOREIGN KEY(department_id) REFERENCES hackfusion.departments (department_id),
	FOREIGN KEY(owner_id) REFERENCES hackfusion.users (id)
)""")
    op.execute(
        """CREATE INDEX department_board ON hackfusion.work_orders (department_id, status, due_at)"""
    )
    op.execute("""CREATE TABLE hackfusion.grievances (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	reference TEXT NOT NULL,
	citizen_id UUID NOT NULL,
	session_id UUID NOT NULL,
	client_submission_id UUID NOT NULL,
	payload_hash TEXT NOT NULL,
	incident_id UUID,
	version_id UUID NOT NULL,
	category_id TEXT NOT NULL,
	original_version_id UUID NOT NULL,
	original_category_id TEXT NOT NULL,
	facts JSONB NOT NULL,
	priority TEXT NOT NULL,
	priority_inputs JSONB NOT NULL,
	status TEXT NOT NULL,
	submitted_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	baseline_due_at TIMESTAMP WITH TIME ZONE NOT NULL,
	due_at TIMESTAMP WITH TIME ZONE NOT NULL,
	escalation_level INTEGER NOT NULL,
	owner_id UUID,
	revision INTEGER NOT NULL,
	PRIMARY KEY (id),
	FOREIGN KEY(version_id, category_id) REFERENCES hackfusion.category_policies (version_id, category_id),
	FOREIGN KEY(original_version_id, original_category_id) REFERENCES hackfusion.category_policies (version_id, category_id),
	FOREIGN KEY(session_id, citizen_id) REFERENCES hackfusion.conversation_sessions (id, citizen_id),
	UNIQUE (session_id),
	UNIQUE (reference),
	UNIQUE (citizen_id, client_submission_id),
	FOREIGN KEY(citizen_id) REFERENCES hackfusion.users (id),
	FOREIGN KEY(incident_id) REFERENCES hackfusion.incidents (id),
	FOREIGN KEY(owner_id) REFERENCES hackfusion.users (id)
)""")
    op.execute(
        """CREATE INDEX citizen_history ON hackfusion.grievances (citizen_id, submitted_at)"""
    )
    op.execute(
        """CREATE INDEX grievance_due ON hackfusion.grievances (status, due_at)"""
    )
    op.execute(
        """CREATE INDEX incident_reports ON hackfusion.grievances (incident_id)"""
    )
    op.execute("""CREATE TABLE hackfusion.historical_grievances (
	version_id UUID NOT NULL,
	batch_id UUID NOT NULL,
	grievance_id TEXT NOT NULL,
	complaint_text TEXT NOT NULL,
	category_id TEXT NOT NULL,
	category TEXT NOT NULL,
	subcategory TEXT NOT NULL,
	department_id TEXT NOT NULL,
	broad_location_taluka TEXT NOT NULL,
	broad_location_locality TEXT NOT NULL,
	submission_date DATE NOT NULL,
	resolution_date DATE,
	status TEXT NOT NULL,
	resolution_text TEXT,
	citizen_feedback TEXT NOT NULL,
	priority TEXT NOT NULL,
	sla_days INTEGER NOT NULL,
	sensitive BOOLEAN NOT NULL,
	identity_hiding BOOLEAN NOT NULL,
	resolution_actor TEXT NOT NULL,
	ai_auto_closed BOOLEAN NOT NULL,
	data_origin TEXT NOT NULL,
	PRIMARY KEY (grievance_id),
	FOREIGN KEY(version_id, category_id) REFERENCES hackfusion.category_policies (version_id, category_id),
	CHECK (sla_days > 0 AND resolution_date >= submission_date),
	CHECK (NOT (ai_auto_closed AND (sensitive OR identity_hiding))),
	FOREIGN KEY(batch_id) REFERENCES hackfusion.seed_batches (id),
	FOREIGN KEY(department_id) REFERENCES hackfusion.departments (department_id)
)""")
    op.execute(
        """CREATE INDEX history_category_date ON hackfusion.historical_grievances (category_id, submission_date)"""
    )
    op.execute(
        """CREATE INDEX history_department ON hackfusion.historical_grievances (department_id)"""
    )
    op.execute("""CREATE TABLE hackfusion.messages (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	session_id UUID NOT NULL,
	provider TEXT NOT NULL,
	sender_ref TEXT NOT NULL,
	message_id TEXT NOT NULL,
	content TEXT NOT NULL,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (provider, sender_ref, message_id),
	FOREIGN KEY(session_id) REFERENCES hackfusion.conversation_sessions (id)
)""")
    op.execute("""CREATE TABLE hackfusion.task_dependencies (
	incident_id UUID NOT NULL,
	task_id UUID NOT NULL,
	prerequisite_id UUID NOT NULL,
	PRIMARY KEY (task_id, prerequisite_id),
	CHECK (task_id <> prerequisite_id),
	FOREIGN KEY(incident_id, task_id) REFERENCES hackfusion.work_orders (incident_id, id),
	FOREIGN KEY(incident_id, prerequisite_id) REFERENCES hackfusion.work_orders (incident_id, id)
)""")
    op.execute("""CREATE TABLE hackfusion.transfer_history (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	task_id UUID NOT NULL,
	from_department TEXT NOT NULL,
	to_department TEXT NOT NULL,
	actor_id UUID NOT NULL,
	reason TEXT NOT NULL,
	revision INTEGER NOT NULL,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	FOREIGN KEY(task_id) REFERENCES hackfusion.work_orders (id),
	FOREIGN KEY(from_department) REFERENCES hackfusion.departments (department_id),
	FOREIGN KEY(to_department) REFERENCES hackfusion.departments (department_id),
	FOREIGN KEY(actor_id) REFERENCES hackfusion.users (id)
)""")
    op.execute("""CREATE TABLE hackfusion.audit_logs (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	grievance_id UUID,
	actor TEXT NOT NULL,
	correlation_id TEXT NOT NULL,
	trace_id TEXT,
	model TEXT,
	confidence FLOAT,
	action TEXT NOT NULL,
	rule TEXT,
	retrieved_ids JSONB NOT NULL,
	summary TEXT NOT NULL,
	result TEXT NOT NULL,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	CHECK (confidence BETWEEN 0 AND 1),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.grievances (id)
)""")
    op.execute(
        """CREATE INDEX audit_correlation ON hackfusion.audit_logs (correlation_id)"""
    )
    op.execute("""CREATE TABLE hackfusion.escalation_history (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	grievance_id UUID NOT NULL,
	trigger_key TEXT NOT NULL,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	old_owner UUID,
	new_owner UUID,
	old_due_at TIMESTAMP WITH TIME ZONE NOT NULL,
	new_due_at TIMESTAMP WITH TIME ZONE NOT NULL,
	level INTEGER NOT NULL,
	reason TEXT NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (grievance_id, trigger_key),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.grievances (id),
	FOREIGN KEY(old_owner) REFERENCES hackfusion.users (id),
	FOREIGN KEY(new_owner) REFERENCES hackfusion.users (id)
)""")
    op.execute("""CREATE TABLE hackfusion.evidence (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	grievance_id UUID,
	session_id UUID,
	task_id UUID,
	uploader_id UUID NOT NULL,
	stage TEXT NOT NULL,
	object_key TEXT NOT NULL,
	sha256 TEXT NOT NULL,
	perceptual_hash TEXT,
	captured_at TIMESTAMP WITH TIME ZONE,
	received_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	gps JSONB,
	assessment JSONB,
	PRIMARY KEY (id),
	CHECK (grievance_id IS NOT NULL OR session_id IS NOT NULL),
	UNIQUE (object_key),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.grievances (id),
	FOREIGN KEY(session_id) REFERENCES hackfusion.conversation_sessions (id),
	FOREIGN KEY(task_id) REFERENCES hackfusion.work_orders (id),
	FOREIGN KEY(uploader_id) REFERENCES hackfusion.users (id)
)""")
    op.execute("""CREATE TABLE hackfusion.feedback (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	grievance_id UUID NOT NULL,
	event_key TEXT NOT NULL,
	decision TEXT NOT NULL,
	comment TEXT,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (event_key),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.grievances (id)
)""")
    op.execute("""CREATE TABLE hackfusion.grievance_embeddings (
	grievance_id UUID NOT NULL,
	model_version TEXT NOT NULL,
	embedding VECTOR NOT NULL,
	PRIMARY KEY (grievance_id, model_version),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.grievances (id)
)""")
    op.execute("""CREATE TABLE hackfusion.grievance_events (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	grievance_id UUID NOT NULL,
	event_type TEXT NOT NULL,
	payload JSONB NOT NULL,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.grievances (id)
)""")
    op.execute(
        """CREATE INDEX event_timeline ON hackfusion.grievance_events (grievance_id, created_at)"""
    )
    op.execute("""CREATE TABLE hackfusion.historical_embeddings (
	grievance_id TEXT NOT NULL,
	model_version TEXT NOT NULL,
	embedding VECTOR NOT NULL,
	PRIMARY KEY (grievance_id, model_version),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.historical_grievances (grievance_id)
)""")
    op.execute("""CREATE TABLE hackfusion.review_queue (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	grievance_id UUID NOT NULL,
	reason TEXT NOT NULL,
	status TEXT NOT NULL,
	reviewer_id UUID,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.grievances (id),
	FOREIGN KEY(reviewer_id) REFERENCES hackfusion.users (id)
)""")
    op.execute("""CREATE TABLE hackfusion.sla_alerts (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	grievance_id UUID NOT NULL,
	trigger_key TEXT NOT NULL,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	reason TEXT NOT NULL,
	risk FLOAT,
	PRIMARY KEY (id),
	UNIQUE (grievance_id, trigger_key),
	FOREIGN KEY(grievance_id) REFERENCES hackfusion.grievances (id)
)""")
    op.execute("""CREATE TABLE hackfusion.notification_outbox (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	event_id UUID NOT NULL,
	recipient_ref TEXT NOT NULL,
	channel TEXT NOT NULL,
	language TEXT NOT NULL,
	payload JSONB NOT NULL,
	status TEXT NOT NULL,
	next_attempt_at TIMESTAMP WITH TIME ZONE,
	PRIMARY KEY (id),
	UNIQUE (event_id, recipient_ref, channel),
	FOREIGN KEY(event_id) REFERENCES hackfusion.grievance_events (id)
)""")
    op.execute(
        """CREATE INDEX outbox_due ON hackfusion.notification_outbox (next_attempt_at) WHERE next_attempt_at IS NOT NULL"""
    )
    op.execute("""CREATE TABLE hackfusion.delivery_attempts (
	id UUID DEFAULT gen_random_uuid() NOT NULL,
	notification_id UUID NOT NULL,
	attempt INTEGER NOT NULL,
	simulated BOOLEAN NOT NULL,
	outcome TEXT NOT NULL,
	provider_ref TEXT,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
	PRIMARY KEY (id),
	UNIQUE (notification_id, attempt),
	FOREIGN KEY(notification_id) REFERENCES hackfusion.notification_outbox (id)
)""")
    op.execute("""
    CREATE FUNCTION hackfusion.guard_history() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
        RAISE EXCEPTION 'Append-only records cannot be changed';
    END;
    $$""")
    for table in ("audit_logs", "grievance_events"):
        op.execute(
            f"CREATE TRIGGER immutable_history BEFORE UPDATE OR DELETE ON hackfusion.{table} FOR EACH ROW EXECUTE FUNCTION hackfusion.guard_history()"
        )


def downgrade():
    op.drop_table("delivery_attempts", schema="hackfusion")
    op.drop_table("notification_outbox", schema="hackfusion")
    op.drop_table("sla_alerts", schema="hackfusion")
    op.drop_table("review_queue", schema="hackfusion")
    op.drop_table("historical_embeddings", schema="hackfusion")
    op.drop_table("grievance_events", schema="hackfusion")
    op.drop_table("grievance_embeddings", schema="hackfusion")
    op.drop_table("feedback", schema="hackfusion")
    op.drop_table("evidence", schema="hackfusion")
    op.drop_table("escalation_history", schema="hackfusion")
    op.drop_table("audit_logs", schema="hackfusion")
    op.drop_table("transfer_history", schema="hackfusion")
    op.drop_table("task_dependencies", schema="hackfusion")
    op.drop_table("messages", schema="hackfusion")
    op.drop_table("historical_grievances", schema="hackfusion")
    op.drop_table("grievances", schema="hackfusion")
    op.drop_table("work_orders", schema="hackfusion")
    op.drop_table("role_grants", schema="hackfusion")
    op.drop_table("knowledge_chunks", schema="hackfusion")
    op.drop_table("conversation_sessions", schema="hackfusion")
    op.drop_table("channel_links", schema="hackfusion")
    op.drop_table("category_policies", schema="hackfusion")
    op.drop_table("users", schema="hackfusion")
    op.drop_table("seed_batches", schema="hackfusion")
    op.drop_table("policy_versions", schema="hackfusion")
    op.drop_table("knowledge_documents", schema="hackfusion")
    op.drop_table("jobs", schema="hackfusion")
    op.drop_table("incidents", schema="hackfusion")
    op.drop_table("departments", schema="hackfusion")
    op.execute("DROP FUNCTION hackfusion.guard_history()")
