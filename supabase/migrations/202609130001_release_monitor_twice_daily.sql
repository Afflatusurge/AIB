-- Preserve the existing Vault-backed invocation; only change its schedule.
select cron.alter_job(jobid, schedule := '0 0,12 * * *')
from cron.job where jobname = 'aiandbusiness-release-monitor';
