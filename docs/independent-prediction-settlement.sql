-- Applied to production on 2026-12-05. Does not bypass result confirmation.
select cron.schedule('korastine-independent-prediction-settlement','*/5 * * * *','select public.korastine_settle_account_picks()');
-- Verification: inspect cron.job and cron.job_run_details for the job name.
-- Rollback: select cron.unschedule('korastine-independent-prediction-settlement');
